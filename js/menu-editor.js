(function () {
  const cfg = window.TATAMU_CONFIG || {};
  const $ = selector => document.querySelector(selector);
  const form = $('#form-menu');
  const errorBox = $('#m-err');
  const imagePreview = $('#m-prev');
  const imageInput = $('#m-file');
  const imageInfo = $('#m-up');
  const imageDelete = $('#m-foto-hapus');
  const saveButton = $('#m-save');
  const itemIdParam = new URLSearchParams(location.search).get('id');
  const itemId = itemIdParam && /^\d+$/.test(itemIdParam) ? Number(itemIdParam) : null;
  const initialCategory = (new URLSearchParams(location.search).get('kategori') || '').trim();
  const categorySelect = $('#m-kategori');
  const categoryHint = $('#m-cat-hint');
  let supabase = null;
  let photoUrl = '';
  let categoryNames = [];
  let toastTimer = null;

  const errorMessage = error => error && error.message ? error.message : 'Terjadi kesalahan.';

  function toast(message, bad) {
    const node = $('#toast');
    if (!node) return;
    node.textContent = message;
    node.classList.toggle('bad', !!bad);
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), 3200);
  }

  function showError(message) {
    errorBox.textContent = message || '';
    errorBox.hidden = !message;
  }

  function renderPhoto() {
    imagePreview.replaceChildren();
    if (photoUrl) {
      const image = document.createElement('img');
      image.alt = '';
      image.src = photoUrl;
      imagePreview.appendChild(image);
    } else {
      imagePreview.textContent = 'Belum ada foto';
    }
    imageDelete.hidden = !photoUrl;
  }

  function renderCategoryOptions(selectedValue) {
    categorySelect.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = categoryNames.length ? 'Pilih kategori…' : 'Belum ada kategori';
    categorySelect.appendChild(placeholder);

    categoryNames.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      categorySelect.appendChild(option);
    });

    const chosen = selectedValue && categoryNames.includes(selectedValue) ? selectedValue : '';
    categorySelect.value = chosen;
    categoryHint.textContent = categoryNames.length
      ? 'Pilih kategori menu. Kelola daftar kategori melalui halaman Kategori.'
      : 'Belum ada kategori. Tambahkan kategori melalui halaman Kategori.';
  }

  function fillForm(item, categories) {
    $('#m-editor-title').textContent = item ? 'Ubah menu' : 'Tambah menu';
    document.title = (item ? 'Ubah Menu' : 'Tambah Menu') + ' — Tatamu Cafe & Gelato';
    $('#m-nama').value = item ? item.nama : '';
    $('#m-desk').value = item ? item.deskripsi : '';
    $('#m-harga').value = item ? item.harga : 0;
    $('#m-ice').value = item ? item.harga_ice : 0;
    $('#m-tag').value = item ? item.tag : '';
    $('#m-urutan').value = item ? item.urutan : categories.nextOrder;
    $('#m-tersedia').checked = item ? item.tersedia : true;
    photoUrl = item ? item.foto || '' : '';

    categoryNames = [...categories.names];
    if (item && item.kategori && !categoryNames.includes(item.kategori)) {
      categoryNames.push(item.kategori);
    }
    const selectedCategory = item
      ? item.kategori
      : (initialCategory && categoryNames.includes(initialCategory) ? initialCategory : '');
    renderCategoryOptions(selectedCategory);

    renderPhoto();
    categorySelect.disabled = false;
    imageInput.disabled = false;
    saveButton.disabled = false;
  }

  async function shrinkImage(file) {
    if (!/^image\//.test(file.type)) throw new Error('File harus berupa gambar.');
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Browser tidak bisa menyiapkan kanvas foto.');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .85));
      if (!blob) throw new Error('Gagal memproses foto.');
      return blob;
    } finally {
      bitmap.close();
    }
  }

  async function uploadPhoto(file) {
    const blob = await shrinkImage(file);
    const path = 'foto/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.webp';
    const { error } = await supabase.storage.from('tatamu').upload(path, blob, {
      contentType: 'image/webp',
      cacheControl: '31536000',
    });
    if (error) throw error;
    return supabase.storage.from('tatamu').getPublicUrl(path).data.publicUrl;
  }

  async function loadEditor() {
    if (itemIdParam && (!itemId || !Number.isSafeInteger(itemId))) {
      showError('ID menu tidak valid.');
      return;
    }
    if (!cfg.url || !cfg.anonKey || !window.supabase) {
      location.replace('login.php');
      return;
    }

    supabase = window.supabase.createClient(cfg.url, cfg.anonKey);
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      showError('Gagal memeriksa sesi: ' + errorMessage(sessionError));
      return;
    }
    if (!sessionData.session) {
      location.replace('login.php');
      return;
    }
    supabase.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') location.replace('login.php');
    });

    const requests = [
      supabase.from('menu_items').select('kategori,urutan'),
      supabase.from('settings').select('value').eq('key', 'menu_categories').maybeSingle(),
    ];
    if (itemId) requests.push(supabase.from('menu_items').select('*').eq('id', itemId).maybeSingle());
    const results = await Promise.all(requests);
    const [menusResult, settingsResult, itemResult] = results;
    if (menusResult.error || settingsResult.error || (itemResult && itemResult.error)) {
      showError('Gagal memuat data menu: ' + errorMessage(menusResult.error || settingsResult.error || itemResult.error));
      return;
    }
    if (itemId && !itemResult.data) {
      showError('Menu yang diminta tidak ditemukan.');
      return;
    }

    let savedCategories = [];
    if (settingsResult.data && settingsResult.data.value) {
      try {
        const parsed = JSON.parse(settingsResult.data.value);
        if (!Array.isArray(parsed) || parsed.some(category => typeof category !== 'string')) {
          throw new Error('Format kategori tersimpan tidak valid.');
        }
        savedCategories = parsed.map(category => category.trim()).filter(Boolean);
      } catch (error) {
        showError('Daftar kategori tidak bisa dibaca: ' + errorMessage(error));
        return;
      }
    }
    const menus = menusResult.data || [];
    const names = [...new Set([
      ...savedCategories,
      ...menus.map(menu => String(menu.kategori || '').trim()).filter(Boolean),
    ])];
    const nextOrder = menus.reduce((max, menu) => Math.max(max, Number(menu.urutan) || 0), 0) + 10;
    fillForm(itemResult ? itemResult.data : null, { names, nextOrder });
  }

  imageInput.addEventListener('change', async () => {
    const file = imageInput.files[0];
    if (!file) return;
    imageInfo.textContent = 'Mengunggah…';
    try {
      photoUrl = await uploadPhoto(file);
      renderPhoto();
      imageInfo.textContent = 'Otomatis dikecilkan agar situs tetap cepat.';
    } catch (error) {
      imageInfo.textContent = 'Gagal: ' + errorMessage(error);
    }
    imageInput.value = '';
  });

  imageDelete.addEventListener('click', () => {
    photoUrl = '';
    renderPhoto();
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    showError('');
    const row = {
      nama: $('#m-nama').value.trim(),
      kategori: $('#m-kategori').value.trim(),
      deskripsi: $('#m-desk').value.trim(),
      harga: Math.max(0, parseInt($('#m-harga').value, 10) || 0),
      harga_ice: Math.max(0, parseInt($('#m-ice').value, 10) || 0),
      tag: $('#m-tag').value.trim(),
      foto: photoUrl,
      urutan: parseInt($('#m-urutan').value, 10) || 0,
      tersedia: $('#m-tersedia').checked,
    };
    if (!row.nama || !row.kategori) {
      showError('Nama dan kategori wajib diisi.');
      return;
    }

    saveButton.disabled = true;
    try {
      const result = itemId
        ? await supabase.from('menu_items').update(row).eq('id', itemId)
        : await supabase.from('menu_items').insert(row);
      if (result.error) throw result.error;
      location.href = 'index.php#menu';
    } catch (error) {
      showError('Menu gagal disimpan: ' + errorMessage(error));
      saveButton.disabled = false;
    }
  });

  loadEditor().catch(error => showError('Gagal memuat editor menu: ' + errorMessage(error)));
})();
