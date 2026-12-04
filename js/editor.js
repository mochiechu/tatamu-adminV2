(function () {
  const cfg = window.TATAMU_CONFIG || {};
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const local = ['localhost', '127.0.0.1', '::1'].includes(location.hostname);
  const configured = !!(cfg.url && cfg.anonKey && !/YOUR-PROJECT|YOUR_SUPABASE|PLACEHOLDER/i.test(cfg.url + ' ' + cfg.anonKey));
  const preview = local && (!configured || !window.supabase);
  const editor = $('#post-content');
  const postId = new URLSearchParams(location.search).get('id');
  let supabase = null, post = null, coverPhoto = '', savedRange = null, toastTimer, slugManual = false;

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
  function fillForm(data) {
    post = data;
    slugManual = !!data;
    $('#editor-title').textContent = data ? 'Edit artikel' : 'Tulis artikel';
    document.title = (data ? 'Edit Artikel' : 'Tulis Artikel') + ' — Tatamu Cafe & Gelato';
    $('#p-judul').value = data ? data.judul : '';
    $('#p-kategori').value = data ? data.kategori : '';
    $('#p-menit').value = data ? data.menit_baca || 3 : 3;
    $('#p-slug').value = data ? data.slug : '';
    $('#p-ring').value = data ? data.ringkasan : '';
    $('#p-terbit').checked = data ? !!data.terbit : false;
    coverPhoto = data ? data.foto || '' : '';
    const content = data ? String(data.isi || '') : '';
    editor.innerHTML = content.trim().startsWith('<')
      ? window.tatamuSanitizeArticleHtml(content)
      : window.tatamuPostEditorHtml(content);
    renderCover();
  }
  function rememberSelection() {
    const selection = window.getSelection();
    if (selection && selection.rangeCount && editor.contains(selection.anchorNode)) {
      savedRange = selection.getRangeAt(0).cloneRange();
    }
  }
  function syncToolbarState() {
    const selection = window.getSelection();
    const inEditor = selection && selection.rangeCount && editor.contains(selection.anchorNode);
    $$('[data-command-state]').forEach(button => {
      button.setAttribute('aria-pressed', String(!!inEditor && document.queryCommandState(button.dataset.commandState)));
    });
  }
  function restoreSelection() {
    editor.focus();
    if (!savedRange) return;
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(savedRange);
  }
  function wrapSelection(styleName, value) {
    restoreSelection();
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount || selection.isCollapsed || !editor.contains(selection.anchorNode)) {
      toast('Pilih teks terlebih dahulu untuk mengubah font, ukuran, atau warna.', true);
      return;
    }
    const range = selection.getRangeAt(0);
    const span = document.createElement('span');
    span.style[styleName] = value;
    try { range.surroundContents(span); }
    catch (error) {
      span.appendChild(range.extractContents());
      range.insertNode(span);
    }
    selection.removeAllRanges();
    const next = document.createRange();
    next.selectNodeContents(span);
    selection.addRange(next);
    savedRange = next.cloneRange();
  }
  function updatePreview() {
    $('#post-preview').innerHTML = window.tatamuRenderPost({
      judul: $('#p-judul').value || 'Judul artikel',
      kategori: $('#p-kategori').value,
      menit_baca: $('#p-menit').value,
      isi: editor.innerHTML,
    });
  }
  async function loadEditor() {
    if (preview) {
      document.body.classList.add('preview-mode');
      $('#preview-banner').hidden = false;
      $('#editor-title').textContent = 'Supabase belum dikonfigurasi';
      $('#form-post').querySelectorAll('input, select, button').forEach(element => { element.disabled = true; });
      editor.contentEditable = 'false';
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
    const { data: postCatRows } = await supabase.from('posts').select('kategori');
    if (Array.isArray(postCatRows)) {
      const list = $('#pkat-list');
      const existing = new Set([...list.options].map(option => option.value.toLowerCase()));
      postCatRows.forEach(item => {
        const cat = String(item.kategori || '').trim();
        if (cat && !existing.has(cat.toLowerCase())) {
          existing.add(cat.toLowerCase());
          const option = document.createElement('option');
          option.value = cat;
          list.appendChild(option);
        }
      });
    }
    if (!postId) return fillForm(null);
    const { data: row, error: loadError } = await supabase.from('posts').select('*').eq('id', postId).maybeSingle();
    if (loadError) return showError('Gagal memuat artikel: ' + errorMessage(loadError));
    if (!row) return showError('Artikel yang diminta tidak ditemukan.');
    fillForm(row);
  }

  document.addEventListener('selectionchange', () => {
    rememberSelection();
    syncToolbarState();
  });
  $('#p-judul').addEventListener('input', () => {
    if (!slugManual) $('#p-slug').value = slugify($('#p-judul').value);
  });
  $('#p-slug').addEventListener('input', () => { slugManual = true; });
  $('.rich-toolbar').addEventListener('mousedown', event => {
    if (event.target.closest('button')) event.preventDefault();
  });
  $$('[data-command]').forEach(button => button.addEventListener('click', () => {
    restoreSelection();
    document.execCommand(button.dataset.command, false);
    rememberSelection();
    if (!$('#post-preview').hidden) updatePreview();
  }));
  $('#block-format').addEventListener('change', event => {
    restoreSelection();
    document.execCommand('formatBlock', false, '<' + event.target.value + '>');
    rememberSelection();
    event.target.value = 'p';
    if (!$('#post-preview').hidden) updatePreview();
  });
  $('#font-family').addEventListener('change', event => {
    if (event.target.value) wrapSelection('fontFamily', event.target.value);
    event.target.value = '';
    if (!$('#post-preview').hidden) updatePreview();
  });
  $('#font-size').addEventListener('change', event => {
    if (event.target.value) wrapSelection('fontSize', event.target.value);
    event.target.value = '';
    if (!$('#post-preview').hidden) updatePreview();
  });
  $('#font-color').addEventListener('change', event => {
    wrapSelection('color', event.target.value);
    if (!$('#post-preview').hidden) updatePreview();
  });
  $('#highlight-color').addEventListener('change', event => {
    wrapSelection('backgroundColor', event.target.value);
    if (!$('#post-preview').hidden) updatePreview();
  });
  $('#insert-link').addEventListener('click', () => {
    const url = prompt('Masukkan alamat tautan (https://...)');
    if (!url) return;
    if (!/^(https?:\/\/|mailto:)/i.test(url)) return toast('Tautan harus menggunakan https://, http://, atau mailto:.', true);
    restoreSelection();
    document.execCommand('createLink', false, url);
    rememberSelection();
    if (!$('#post-preview').hidden) updatePreview();
  });
  $('#insert-table').addEventListener('click', () => {
    const rowsText = prompt('Jumlah baris tabel (1–20):');
    if (rowsText === null) return;
    const columnsText = prompt('Jumlah kolom tabel (1–10):');
    if (columnsText === null) return;
    const rows = Number(rowsText);
    const columns = Number(columnsText);
    if (!Number.isInteger(rows) || rows < 1 || rows > 20 || !Number.isInteger(columns) || columns < 1 || columns > 10) {
      return toast('Tabel harus berisi 1–20 baris dan 1–10 kolom.', true);
    }
    let table = '<table><thead><tr>';
    for (let column = 0; column < columns; column++) table += '<th>Judul</th>';
    table += '</tr></thead><tbody>';
    for (let row = 1; row < rows; row++) {
      table += '<tr>';
      for (let column = 0; column < columns; column++) table += '<td><br></td>';
      table += '</tr>';
    }
    table += '</tbody></table>';
    restoreSelection();
    document.execCommand('insertHTML', false, table);
    rememberSelection();
    if (!$('#post-preview').hidden) updatePreview();
  });
  editor.addEventListener('input', () => {
    rememberSelection();
    if (!$('#post-preview').hidden) updatePreview();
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
    const content = window.tatamuSanitizeArticleHtml(editor.innerHTML);
    if (!content.trim()) return showError('Isi artikel belum diisi.');
    if (preview) return showError('Supabase harus dikonfigurasi agar artikel tersimpan dan tampil di situs publik.');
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
    const saveButton = $('#save-post');
    saveButton.disabled = true;
    try {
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
    }
  });

  loadEditor();
})();
