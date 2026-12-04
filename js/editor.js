(function () {
  const cfg = window.TATAMU_CONFIG || {};
  const $ = selector => document.querySelector(selector);
  const local = ['localhost', '127.0.0.1', '::1'].includes(location.hostname);
  const configured = !!(cfg.url && cfg.anonKey && !/YOUR-PROJECT|YOUR_SUPABASE|PLACEHOLDER/i.test(cfg.url + ' ' + cfg.anonKey));
  const preview = local && (!configured || !window.supabase);
  const editorElement = $('#post-content');
  const postId = new URLSearchParams(location.search).get('id');
  let supabase = null, richEditor = null, post = null, coverPhoto = '', toastTimer, slugManual = false;
  let postCategories = [];

  function showError(text) {
    $('#p-err').textContent = text || '';
    $('#p-err').hidden = !text;
  }
  function toast(text, bad) {
    const node = $('#toast');
    node.textContent = text;
    node.classList.toggle('bad', !!bad);
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), 3200);
  }
  const errorMessage = error => error && error.message ? error.message : 'Terjadi kesalahan.';
  const slugify = value => String(value).toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 80);

  async function shrinkImage(file, max = 1400) {
    if (!/^image\//.test(file.type)) throw new Error('File harus berupa gambar.');
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Browser tidak bisa menyiapkan kanvas foto.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .85));
    if (!blob) throw new Error('Gagal memproses foto.');
    return blob;
  }
  async function uploadCover(file) {
    const blob = await shrinkImage(file);
    if (preview) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Gagal membaca foto untuk pratinjau lokal.'));
        reader.readAsDataURL(blob);
      });
    }
    const path = 'foto/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.webp';
    const { error } = await supabase.storage.from('tatamu').upload(path, blob, {
      contentType: 'image/webp',
      cacheControl: '31536000',
    });
    if (error) throw error;
    return supabase.storage.from('tatamu').getPublicUrl(path).data.publicUrl;
  }
  function renderCover() {
    $('#p-prev').innerHTML = coverPhoto ? `<img alt="" src="${window.tatamuEsc(coverPhoto)}">` : 'Belum ada foto';
    $('#p-foto-hapus').hidden = !coverPhoto;
  }
  function renderPostCategories(selected = '') {
    const select = $('#p-kategori');
    const categories = [...postCategories];
    if (selected && !categories.includes(selected)) categories.unshift(selected);
    select.replaceChildren(new Option('Tanpa kategori', ''));
    categories.forEach(category => select.add(new Option(category, category)));
    select.value = selected;
  }
  function fillForm(data) {
    post = data;
    slugManual = !!data;
    $('#editor-title').textContent = data ? 'Edit artikel' : 'Tulis artikel';
    document.title = (data ? 'Edit Artikel' : 'Tulis Artikel') + ' — Tatamu Cafe & Gelato';
    $('#p-judul').value = data ? data.judul : '';
    renderPostCategories(data ? String(data.kategori || '').trim() : '');
    $('#p-menit').value = data ? data.menit_baca || 3 : 3;
    $('#p-slug').value = data ? data.slug : '';
    $('#p-ring').value = data ? data.ringkasan : '';
    $('#p-terbit').checked = data ? !!data.terbit : false;
    coverPhoto = data ? data.foto || '' : '';
    const content = data ? String(data.isi || '') : '';
    richEditor.setContent(content.trim().startsWith('<')
      ? window.tatamuSanitizeArticleHtml(content)
      : window.tatamuPostEditorHtml(content));
    renderCover();
  }
  function updatePreview() {
    if (!richEditor) return;
    $('#post-preview').innerHTML = window.tatamuRenderPost({
      judul: $('#p-judul').value || 'Judul artikel',
      kategori: $('#p-kategori').value,
      menit_baca: $('#p-menit').value,
      isi: richEditor.getContent(),
    });
  }
  async function uploadArticleImage(file, progress) {
    if (!supabase) throw new Error('Sesi Supabase belum siap untuk mengunggah gambar.');
    const blob = await shrinkImage(file, 1600);
    if (progress) progress(35);
    const path = 'foto/artikel-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.webp';
    const { error } = await supabase.storage.from('tatamu').upload(path, blob, {
      contentType: 'image/webp',
      cacheControl: '31536000',
    });
    if (error) throw error;
    if (progress) progress(100);
    return supabase.storage.from('tatamu').getPublicUrl(path).data.publicUrl;
  }
  function initializeRichEditor() {
    if (!window.tinymce) throw new Error('TinyMCE tidak berhasil dimuat. Periksa koneksi internet lalu muat ulang halaman.');
    return window.tinymce.init({
      selector: '#post-content',
      license_key: 'gpl',
      plugins: 'lists link image table wordcount',
      toolbar: 'undo redo | blocks fontfamily fontsize | bold italic underline strikethrough subscript superscript | forecolor backcolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | link image table hr | removeformat',
      toolbar_mode: 'sliding',
      menubar: false,
      branding: false,
      promotion: false,
      height: 480,
      min_height: 380,
      resize: true,
      statusbar: true,
      elementpath: false,
      automatic_uploads: true,
      image_title: true,
      image_caption: false,
      images_file_types: 'jpg,jpeg,png,gif,webp',
      file_picker_types: 'image',
      images_upload_handler: (blobInfo, progress) => uploadArticleImage(blobInfo.blob(), progress),
      file_picker_callback: (callback, value, meta) => {
        if (meta.filetype !== 'image') return;
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/jpeg,image/png,image/gif,image/webp';
        input.addEventListener('change', async () => {
          const file = input.files && input.files[0];
          if (!file) return;
          try {
            const url = await uploadArticleImage(file);
            callback(url, { alt: file.name.replace(/\.[^.]+$/, '') });
          } catch (error) {
            toast('Gambar gagal diunggah: ' + errorMessage(error), true);
          }
        });
        input.click();
      },
      font_family_formats: 'Arial=Arial,Helvetica,sans-serif;Georgia=Georgia,serif;Times New Roman=Times New Roman,serif;Verdana=Verdana,sans-serif;Courier New=Courier New,monospace',
      font_size_formats: '10px 12px 14px 16px 18px 20px 24px 28px 32px 36px 48px 64px 72px',
      content_style: 'body { font-family: Arial, sans-serif; font-size: 16px; line-height: 1.65; color: #342b25; } img { max-width: 100%; height: auto; } table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #d4c8b8; padding: 8px; }',
      setup: instance => {
        instance.on('input change undo redo', () => {
          if (!$('#post-preview').hidden) updatePreview();
        });
      },
    });
  }
  async function loadEditor() {
    if (preview) {
      document.body.classList.add('preview-mode');
      $('#preview-banner').hidden = false;
      $('#editor-title').textContent = 'Supabase belum dikonfigurasi';
      $('#form-post').querySelectorAll('input, select, button').forEach(element => { element.disabled = true; });
      editorElement.disabled = true;
      richEditor.mode.set('readonly');
      return;
    }
    if (!configured || !window.supabase) {
      location.replace('login.php');
      return;
    }
    supabase = window.supabase.createClient(cfg.url, cfg.anonKey);
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      showError('Gagal memeriksa sesi: ' + errorMessage(error));
      return;
    }
    if (!data.session) {
      location.replace('login.php');
      return;
    }
    supabase.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') location.replace('login.php');
    });
    const [postCategoriesResult, savedCategoriesResult] = await Promise.all([
      supabase.from('posts').select('kategori'),
      supabase.from('settings').select('value').eq('key', 'post_categories').maybeSingle(),
    ]);
    const categoryErrors = [postCategoriesResult.error, savedCategoriesResult.error].filter(Boolean);
    if (categoryErrors.length) {
      toast('Daftar kategori blog tidak bisa dimuat: ' + categoryErrors.map(errorMessage).join('; '), true);
    }
    let savedPostCategories = [];
    if (savedCategoriesResult.data && savedCategoriesResult.data.value) {
      try {
        const parsed = JSON.parse(savedCategoriesResult.data.value);
        if (!Array.isArray(parsed) || parsed.some(category => typeof category !== 'string')) {
          throw new Error('Format kategori tersimpan tidak valid.');
        }
        savedPostCategories = parsed.map(category => category.trim()).filter(Boolean);
      } catch (error) {
        toast('Daftar kategori blog tidak bisa dibaca: ' + errorMessage(error), true);
      }
    }
    const postCatRows = postCategoriesResult.data || [];
    postCategories = [...new Set([
      ...savedPostCategories,
      ...postCatRows.map(item => String(item.kategori || '').trim()),
    ].map(category => String(category).trim()).filter(Boolean))];
    renderPostCategories();
    if (!postId) return fillForm(null);
    const { data: row, error: loadError } = await supabase.from('posts').select('*').eq('id', postId).maybeSingle();
    if (loadError) return showError('Gagal memuat artikel: ' + errorMessage(loadError));
    if (!row) return showError('Artikel yang diminta tidak ditemukan.');
    fillForm(row);
  }

  $('#p-judul').addEventListener('input', () => {
    if (!slugManual) $('#p-slug').value = slugify($('#p-judul').value);
    if (!$('#post-preview').hidden) updatePreview();
  });
  $('#p-slug').addEventListener('input', () => { slugManual = true; });
  ['#p-kategori', '#p-menit'].forEach(selector => {
    $(selector).addEventListener(selector === '#p-kategori' ? 'change' : 'input', () => {
      if (!$('#post-preview').hidden) updatePreview();
    });
  });
  $('#toggle-preview').addEventListener('click', () => {
    const box = $('#post-preview');
    box.hidden = !box.hidden;
    $('#toggle-preview').textContent = box.hidden ? 'Lihat pratinjau' : 'Sembunyikan pratinjau';
    if (!box.hidden) updatePreview();
  });
  $('#p-file').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    $('#p-up').textContent = 'Memproses foto…';
    try {
      coverPhoto = await uploadCover(file);
      renderCover();
      $('#p-up').textContent = 'Foto otomatis dikecilkan agar tetap cepat.';
    } catch (error) {
      $('#p-up').textContent = 'Gagal: ' + errorMessage(error);
    }
    event.target.value = '';
  });
  $('#p-foto-hapus').addEventListener('click', () => {
    coverPhoto = '';
    renderCover();
  });
  $('#save-draft').addEventListener('click', () => {
    $('#p-terbit').checked = false;
    $('#form-post').requestSubmit();
  });
  $('#form-post').addEventListener('submit', async event => {
    event.preventDefault();
    showError('');
    const title = $('#p-judul').value.trim();
    const slug = slugify($('#p-slug').value || title);
    if (!title) return showError('Judul artikel wajib diisi.');
    if (!slug) return showError('Alamat artikel (slug) tidak valid.');
    if (preview) return showError('Supabase harus dikonfigurasi agar artikel tersimpan dan tampil di situs publik.');
    if (!richEditor) return showError('Editor artikel belum siap. Muat ulang halaman lalu coba kembali.');
    const saveButton = $('#save-post');
    const draftButton = $('#save-draft');
    saveButton.disabled = true;
    draftButton.disabled = true;
    try {
      await richEditor.uploadImages();
      const rawContent = richEditor.getContent();
      if (/<img\b[^>]*\bsrc=["'](?:blob:|data:image\/)/i.test(rawContent)) {
        throw new Error('Gambar artikel belum berhasil diunggah. Periksa koneksi lalu coba simpan lagi.');
      }
      const content = window.tatamuSanitizeArticleHtml(rawContent);
      if (!content.trim()) {
        showError('Isi artikel belum diisi.');
        return;
      }
      const row = {
        judul: title,
        slug,
        kategori: $('#p-kategori').value.trim(),
        ringkasan: $('#p-ring').value.trim(),
        foto: coverPhoto,
        menit_baca: Math.max(1, Math.min(60, parseInt($('#p-menit').value, 10) || 3)),
        isi: content,
        terbit: $('#p-terbit').checked,
        updated_at: new Date().toISOString(),
      };
      const query = supabase.from('posts');
      const { error } = post ? await query.update(row).eq('id', post.id) : await query.insert(row);
      if (error) throw error;
      location.replace('index.php#blog');
    } catch (error) {
      showError(/duplicate|unique/i.test(error.message || '')
        ? 'Slug sudah dipakai artikel lain. Ganti slug-nya.'
        : errorMessage(error));
    } finally {
      saveButton.disabled = false;
      draftButton.disabled = false;
    }
  });

  async function startEditor() {
    const saveButtons = [$('#save-draft'), $('#save-post')];
    saveButtons.forEach(button => { button.disabled = true; });
    try {
      const instances = await initializeRichEditor();
      richEditor = instances[0];
      if (!richEditor) throw new Error('TinyMCE tidak menghasilkan editor yang dapat digunakan.');
      saveButtons.forEach(button => { button.disabled = false; });
      await loadEditor();
    } catch (error) {
      showError('Gagal menyiapkan editor artikel: ' + errorMessage(error));
    }
  }

  startEditor();
})();
