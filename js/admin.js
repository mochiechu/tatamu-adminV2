// TATAMU admin — login, kelola menu, blog, pengaturan (Supabase).
(function () {
  const cfg = window.TATAMU_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = window.tatamuEsc;
  const isLocal = ['localhost', '127.0.0.1', '::1'].includes(location.hostname);
  const configured = !!(cfg.url && cfg.anonKey && !/YOUR-PROJECT|YOUR_SUPABASE|PLACEHOLDER/i.test(cfg.url + ' ' + cfg.anonKey));
  const preview = isLocal && (!configured || !window.supabase);
  const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const hargaTeks = m => {
    const h = m.harga || 0, i = m.harga_ice || 0;
    if (h > 0 && i > 0) return 'Hot ' + rp(h) + ' · Ice ' + rp(i);
    if (i > 0) return 'Ice ' + rp(i);
    return h > 0 ? rp(h) : null;
  };
  const LOCAL_SITE = isLocal ? new URL('../', location.href).href.replace(/\/+$/, '') : '';
  const SITE = (cfg.siteUrl && /^https?:\/\//i.test(cfg.siteUrl) ? cfg.siteUrl : LOCAL_SITE).replace(/\/+$/, '');
  const PH = ['ph-latte', 'ph-berry', 'ph-pistachio'];
  const ICON = {};
  let sb = null;
  let menu = [], posts = [], settings = {}, menuCategories = [];
  let postCategories = [];
  let postCategoryCounts = new Map();
  let postLimit = 10, postOffset = 0, postTotal = 0;
  let postAllTotal = 0, postPublishedTotal = 0, postCategory = '';
  let menuLoadError = '', postsLoadError = '';
  let currentUserId = '', adminUsers = [], editingUserId = '', editingCategory = '', editingCategoryType = 'menu';

  function parseMenuCategories(raw) {
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.some(category => typeof category !== 'string')) {
      throw new Error('Format daftar kategori tersimpan tidak valid.');
    }
    return [...new Set(parsed.map(category => category.trim()).filter(Boolean))];
  }

  // ── Util ───────────────────────────────────────────────
  let toastT;
  function toast(msg, bad) {
    const t = $('#toast');
    t.textContent = msg; t.classList.toggle('bad', !!bad); t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200);
  }
  const setErr = (el, msg) => { el.textContent = msg || ''; el.hidden = !msg; };
  const pesan = e => (e && e.message) ? e.message : 'Terjadi kesalahan.';
  const slugify = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  // ── Tampilan & navigasi ────────────────────────────────
  function tampilkan(view) {
    $('#view-app').hidden = view !== 'app';
  }
  const HALAMAN = ['ringkasan', 'menu', 'kategori', 'blog', 'pengaturan', 'pengguna'];
  function buka(p) {
    if (!HALAMAN.includes(p)) p = 'ringkasan';
    HALAMAN.forEach(h => { $('#p-' + h).hidden = h !== p; });
    $$('[data-nav]').forEach(b => b.classList.toggle('is-active', b.dataset.nav === p));
    if (location.hash !== '#' + p) history.replaceState(null, '', '#' + p);
    window.scrollTo(0, 0);
    if (p === 'pengguna') muatPengguna();
  }
  function pesanPengguna(text, error) {
    const node = $('#users-message');
    node.textContent = text || '';
    node.className = 'msg user-admin-message ' + (error ? 'err' : 'warn');
    node.hidden = !text;
  }
  async function apiPengguna(method, path, body) {
    const { data, error } = await sb.auth.getSession();
    if (error) throw new Error(pesan(error));
    if (!data.session) throw new Error('Sesi login berakhir. Silakan masuk kembali.');
    const request = accessToken => fetch('api/users-api.php' + (path || ''), {
      method,
      headers: {
        Authorization: 'Bearer ' + accessToken,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    let response = await request(data.session.access_token);
    if (response.status === 401) {
      const { data: refreshed, error: refreshError } = await sb.auth.refreshSession();
      if (refreshError || !refreshed.session) {
        await sb.auth.signOut({ scope: 'local' });
        location.replace('login.php');
        throw new Error('Sesi login berakhir. Silakan masuk kembali.');
      }
      response = await request(refreshed.session.access_token);
      if (response.status === 401) {
        await sb.auth.signOut({ scope: 'local' });
        location.replace('login.php');
        throw new Error('Sesi login berakhir. Silakan masuk kembali.');
      }
    }
    let result;
    try { result = await response.json(); }
    catch (e) { throw new Error('Respons pengelolaan akun tidak valid.'); }
    if (!response.ok) throw new Error(result.error || 'Permintaan pengelolaan akun gagal.');
    return result;
  }
  function gambarPengguna() {
    const list = $('#users-list');
    if (!adminUsers.length) {
      list.innerHTML = '<div class="card empty"><p>Belum ada akun admin yang bisa ditampilkan.</p></div>';
      return;
    }
    list.innerHTML = adminUsers.map(user => {
      const name = user.name || 'Nama belum diatur';
      const protectedUser = user.protected || user.id === currentUserId;
      const signedIn = user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleDateString('id-ID') : 'Belum pernah login';
      return `<div class="row user-row" data-user-id="${esc(user.id)}">
        <div class="thumb ph-pistachio"><svg class="ico"><use href="#i-user"/></svg></div>
        <div class="row-main user-meta"><h3>${esc(name)}</h3><p>Username: ${esc(user.username)}</p><small>Login terakhir: ${esc(signedIn)}</small></div>
        <span class="user-protected">${protectedUser ? 'Pengelola utama' : 'Admin'}</span>
        <div class="row-act">
          <button class="icon-btn" type="button" data-user-act="edit" aria-label="Edit ${esc(user.username)}"><svg class="ico"><use href="#i-edit"/></svg></button>
          <button class="icon-btn danger" type="button" data-user-act="delete" aria-label="Hapus ${esc(user.username)}" ${protectedUser ? 'disabled title="Akun pengelola utama tidak dapat dihapus"' : ''}><svg class="ico"><use href="#i-trash"/></svg></button>
        </div>
      </div>`;
    }).join('');
  }
  async function muatPengguna() {
    if (preview) {
      adminUsers = [];
      gambarPengguna();
      pesanPengguna('Pengelolaan akun memerlukan Supabase. Isi url, anon_key, service_role_key, dan admin_manager_email di config/secrets.php; pratinjau lokal tidak membuat atau menghapus akun login.', false);
      $('#form-user-create').querySelectorAll('input, button').forEach(el => { el.disabled = true; });
      return;
    }
    pesanPengguna('', false);
    $('#users-list').innerHTML = '<div class="card empty"><p>Memuat akun…</p></div>';
    $('#form-user-create').querySelectorAll('input, button').forEach(el => { el.disabled = true; });
    try {
      const result = await apiPengguna('GET', '', null);
      currentUserId = result.current_user_id || currentUserId;
      adminUsers = result.users || [];
      gambarPengguna();
      $('#form-user-create').querySelectorAll('input, button').forEach(el => { el.disabled = false; });
    } catch (error) {
      adminUsers = [];
      gambarPengguna();
      pesanPengguna(pesan(error), true);
      $('#form-user-create').querySelectorAll('input, button').forEach(el => { el.disabled = true; });
    }
  }
  function editPengguna(user) {
    editingUserId = user.id;
    $('#user-edit-username').value = user.username || '';
    $('#user-edit-name').value = user.name || '';
    $('#user-edit-password').value = '';
    setErr($('#user-edit-error'), '');
    $('#dlg-user').showModal();
  }
  $$('[data-nav]').forEach(b => b.addEventListener('click', () => buka(b.dataset.nav)));
  $$('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    $$('[data-close]', d).forEach(b => b.addEventListener('click', () => d.close()));
  });

  // ── Muat data ──────────────────────────────────────────
  async function muatSemua() {
    if (preview) {
      const results = await Promise.allSettled([
        tatamuFetch('menu_items?select=*&tersedia=eq.true&order=urutan.asc,id.asc'),
        tatamuFetch('posts?select=*&terbit=eq.true&order=created_at.desc'),
        tatamuFetch('settings?select=key,value'),
      ]);
      menuLoadError = results[0].status === 'rejected' ? pesan(results[0].reason) : '';
      postsLoadError = results[1].status === 'rejected' ? pesan(results[1].reason) : '';
      if (results[0].status === 'fulfilled') menu = results[0].value;
      else menu = [];
      if (results[1].status === 'fulfilled') posts = results[1].value;
      else posts = [];
      settings = results[2].status === 'fulfilled'
        ? Object.fromEntries(results[2].value.map(row => [row.key, row.value]))
        : {};
      postAllTotal = posts.length;
      postPublishedTotal = posts.length;
      postTotal = posts.filter(post => !postCategory || post.kategori === postCategory).length;
      postCategoryCounts = new Map();
      posts.forEach(post => {
        const category = String(post.kategori || '').trim();
        if (category) postCategoryCounts.set(category, (postCategoryCounts.get(category) || 0) + 1);
      });
      let savedPostCategories = [];
      if (settings.post_categories) {
        try {
          savedPostCategories = parseMenuCategories(settings.post_categories);
        } catch (error) {
          toast('Daftar kategori blog tidak bisa dibaca: ' + pesan(error), true);
        }
      }
      postCategories = [...new Set([
        ...savedPostCategories,
        ...posts.map(post => String(post.kategori || '').trim()).filter(Boolean),
      ])].sort((a, b) => a.localeCompare(b, 'id'));
      let savedCategories = [];
      if (settings.menu_categories) {
        try {
          savedCategories = parseMenuCategories(settings.menu_categories);
        } catch (error) {
          toast('Daftar kategori tidak bisa dibaca: ' + pesan(error), true);
        }
      }
      menuCategories = [...new Set([...savedCategories, ...menu.map(item => String(item.kategori || '').trim()).filter(Boolean)])];
      if (postOffset >= postTotal && postOffset > 0) postOffset = Math.max(0, Math.ceil(postTotal / postLimit) - 1) * postLimit;
      if (results[2].status === 'rejected') toast('Pengaturan publik tidak bisa dimuat: ' + pesan(results[2].reason), true);
      gambarRingkasan(); gambarMenu(); gambarKategori(); gambarPosts(); isiPengaturan();
      return;
    }
    let postQuery = sb.from('posts').select('*', { count: 'exact' })
      .order('created_at', { ascending: false }).order('id', { ascending: false });
    if (postCategory) postQuery = postQuery.eq('kategori', postCategory);
    const [m, p, s, categoriesResult, allPostsCount, publishedPostsCount] = await Promise.all([
      sb.from('menu_items').select('*').order('urutan').order('id'),
      postQuery.range(postOffset, postOffset + postLimit - 1),
      sb.from('settings').select('*'),
      sb.from('posts').select('kategori'),
      sb.from('posts').select('id', { count: 'exact', head: true }),
      sb.from('posts').select('id', { count: 'exact', head: true }).eq('terbit', true),
    ]);
    settings = Object.fromEntries((s.data || []).map(r => [r.key, r.value]));
    const gagal = m.error || p.error || s.error || allPostsCount.error || publishedPostsCount.error;
    if (gagal) toast('Gagal memuat data: ' + pesan(gagal) + ' (sudah menjalankan schema.sql?)', true);
    menuLoadError = m.error ? pesan(m.error) : '';
    menu = m.data || [];
    posts = p.data || [];
    postTotal = p.count || 0;
    postAllTotal = allPostsCount.count || 0;
    postPublishedTotal = publishedPostsCount.count || 0;
    postsLoadError = p.error || allPostsCount.error || publishedPostsCount.error
      ? pesan(p.error || allPostsCount.error || publishedPostsCount.error)
      : '';
    const categoryRows = !categoriesResult.error && Array.isArray(categoriesResult.data)
      ? categoriesResult.data
      : posts;
    postCategoryCounts = new Map();
    categoryRows.forEach(post => {
      const category = String(post.kategori || '').trim();
      if (category) postCategoryCounts.set(category, (postCategoryCounts.get(category) || 0) + 1);
    });
    if (categoriesResult.error) toast('Kategori artikel tidak bisa dimuat: ' + pesan(categoriesResult.error), true);
    let savedPostCategories = [];
    if (settings.post_categories) {
      try {
        savedPostCategories = parseMenuCategories(settings.post_categories);
      } catch (error) {
        toast('Daftar kategori blog tidak bisa dibaca: ' + pesan(error), true);
      }
    }
    postCategories = [...new Set([
      ...savedPostCategories,
      ...categoryRows.map(post => String(post.kategori || '').trim()).filter(Boolean),
    ])].sort((a, b) => a.localeCompare(b, 'id'));
    if (!p.error && postOffset >= postTotal && postOffset > 0) {
      postOffset = Math.max(0, Math.ceil(postTotal / postLimit) - 1) * postLimit;
      return muatSemua();
    }
    let savedCategories = [];
    if (settings.menu_categories) {
      try {
        savedCategories = parseMenuCategories(settings.menu_categories);
      } catch (error) {
        toast('Daftar kategori tidak bisa dibaca: ' + pesan(error), true);
      }
    }
    menuCategories = [...new Set([...savedCategories, ...menu.map(item => String(item.kategori || '').trim()).filter(Boolean)])];
    gambarRingkasan(); gambarMenu(); gambarKategori(); gambarPosts(); isiPengaturan();
  }

  // ── Ringkasan ──────────────────────────────────────────
  function gambarRingkasan() {
    const aktif = menu.filter(item => item.tersedia).length;
    const terbit = postPublishedTotal;
    const totalPosts = postAllTotal;
    $('#stats').innerHTML = `
      <div class="stat s1"><b>${aktif}</b><span>Menu aktif</span><small>${menu.length - aktif} disembunyikan</small></div>
      <div class="stat s2"><b>${terbit}</b><span>Artikel terbit</span><small>${Math.max(0, totalPosts - terbit)} draf</small></div>
      <div class="stat s3"><b>${esc(settings.jam_buka || '—')}–${esc(settings.jam_tutup || '—')}</b><span>Jam buka (WIB)</span><small>Setiap hari</small></div>
      <div class="stat s4"><b style="font-size:1.4rem;line-height:1.2">${esc(settings.wa_number || '—')}</b><span>WhatsApp</span><small>Dipakai semua tombol chat</small></div>`;
  }

  // ── Menu ───────────────────────────────────────────────
  function categoryForm(type) {
    const prefix = type === 'blog' ? 'post-category' : 'category';
    return {
      name: $('#' + prefix + '-name'),
      error: $('#' + prefix + '-error'),
      title: $('#' + prefix + '-form-title'),
      save: $('#' + prefix + '-save'),
      cancel: $('#' + prefix + '-cancel'),
    };
  }
  function categoryList(type) {
    return type === 'blog' ? postCategories : menuCategories;
  }
  function gambarDaftarKategori(type) {
    const isBlog = type === 'blog';
    const categories = categoryList(type);
    const list = $(isBlog ? '#post-categories-list' : '#menu-categories-list');
    const noun = isBlog ? 'artikel' : 'menu';
    if (!categories.length) {
      list.innerHTML = `<div class="card empty"><p>Belum ada kategori ${noun}.</p></div>`;
      return;
    }
    const counts = isBlog ? postCategoryCounts : new Map();
    if (!isBlog) {
      menu.forEach(item => {
        const cat = String(item.kategori || '').trim();
        if (cat) counts.set(cat, (counts.get(cat) || 0) + 1);
      });
    }
    list.innerHTML = categories.map(cat => {
      const count = counts.get(cat) || 0;
      const actions = preview ? '' : `<div class="category-row-actions">
        <button type="button" class="icon-btn" data-cat-act="edit" aria-label="Ubah kategori ${esc(cat)}" title="Ubah nama kategori"><svg class="ico"><use href="#i-edit"/></svg></button>
        <button type="button" class="icon-btn danger" data-cat-act="delete" aria-label="Hapus kategori ${esc(cat)}" title="Hapus kategori"><svg class="ico"><use href="#i-trash"/></svg></button>
      </div>`;
      return `<div class="category-row" data-category-type="${type}" data-category="${esc(cat)}">
        <div class="category-row-main"><strong>${esc(cat)}</strong><small>${count} ${noun}</small></div>
        ${actions}
      </div>`;
    }).join('');
  }
  function gambarKategori() {
    gambarDaftarKategori('menu');
    gambarDaftarKategori('blog');
  }

  function editKategori(categoryName, type) {
    if (editingCategory && editingCategoryType !== type) resetCategoryForm(editingCategoryType);
    editingCategory = categoryName;
    editingCategoryType = type;
    const form = categoryForm(type);
    form.name.value = categoryName;
    setErr(form.error, '');
    form.title.textContent = 'Ubah kategori';
    form.save.textContent = 'Simpan perubahan';
    form.cancel.hidden = false;
    form.name.focus();
  }
  function resetCategoryForm(type) {
    const formType = type || editingCategoryType;
    const form = categoryForm(formType);
    if (editingCategoryType === formType) editingCategory = '';
    form.name.value = '';
    form.title.textContent = formType === 'blog' ? 'Kategori blog' : 'Kategori menu';
    form.save.textContent = 'Tambah kategori';
    form.cancel.hidden = true;
    setErr(form.error, '');
  }

  function gambarMenu() {
    const q = $('#menu-q').value.trim().toLowerCase();
    const selCat = $('#menu-cat');
    const cats = menuCategories;
    const pilih = selCat.value && (selCat.value === 'Semua' || cats.includes(selCat.value)) ? selCat.value : 'Semua';
    selCat.innerHTML = ['Semua', ...cats].map(c => `<option value="${esc(c)}"${c === pilih ? ' selected' : ''}>${esc(c)}</option>`).join('');
    const readOnlyMenu = preview;
    $('#btn-menu-new').disabled = readOnlyMenu;
    const tampil = menu.filter(m => (selCat.value === 'Semua' || m.kategori === selCat.value) && (!q || (m.nama + ' ' + m.deskripsi).toLowerCase().includes(q)));
    if (!menu.length) {
      $('#menu-list').innerHTML = menuLoadError
        ? `<div class="card empty"><h3>Menu gagal dimuat</h3><p>${esc(menuLoadError)}</p></div>`
        : `<div class="card empty"><h3>Belum ada menu</h3><p>${preview ? 'Menu yang tersedia di situs publik akan muncul di sini.' : 'Tambahkan menu pertama lewat tombol “Tambah menu”.'}</p></div>`;
      return;
    }
    if (!tampil.length) { $('#menu-list').innerHTML = `<div class="card empty"><p>Tidak ada menu yang cocok.</p></div>`; return; }

    const urut = [...new Set([...cats, ...menu.map(m => m.kategori)])].filter(c => tampil.some(m => m.kategori === c));
    $('#menu-list').innerHTML = urut.map(c => {
      const warna = PH[Math.max(0, cats.indexOf(c)) % 3];
      const items = tampil.filter(m => m.kategori === c);
      return `<div class="group"><div class="group-head"><h2>${esc(c)}</h2><span class="count">${items.length} menu</span></div><div class="rows">${items.map(m => `
        <div class="row${m.tersedia ? '' : ' off'}" data-id="${m.id}">
          <div class="thumb ${warna}">${m.foto ? `<img alt="" loading="lazy" src="${esc(m.foto)}" onerror="this.remove()">` : `<svg class="ico"><use href="#${ICON[c] || 'i-utensils'}"/></svg>`}</div>
          <div class="row-main"><h3>${esc(m.nama)}${m.tag ? ` <span class="pill">${esc(m.tag)}</span>` : ''}${m.tersedia ? '' : ' <span class="pill draft">Disembunyikan</span>'}</h3>${m.deskripsi ? `<p>${esc(m.deskripsi)}</p>` : ''}</div>
          <span class="price${hargaTeks(m) ? '' : ' is-empty'}">${hargaTeks(m) || 'Rp —'}</span>
          <div class="row-act">
            <label class="switch" title="Tersedia"><input type="checkbox" data-act="toggle"${m.tersedia ? ' checked' : ''}${readOnlyMenu ? ' disabled' : ''} aria-label="Tersedia: ${esc(m.nama)}"><i></i></label>
            <button class="icon-btn" type="button" data-act="edit" aria-label="Ubah ${esc(m.nama)}"${readOnlyMenu ? ' disabled' : ''}><svg class="ico"><use href="#i-edit"/></svg></button>
            <button class="icon-btn danger" type="button" data-act="hapus" aria-label="Hapus ${esc(m.nama)}"${readOnlyMenu ? ' disabled' : ''}><svg class="ico"><use href="#i-trash"/></svg></button>
          </div>
        </div>`).join('')}</div></div>`;
    }).join('');
  }

  $('#btn-menu-new').addEventListener('click', () => {
    const selected = $('#menu-cat').value;
    const query = selected && selected !== 'Semua' ? '?kategori=' + encodeURIComponent(selected) : '';
    location.href = 'menu-editor.php' + query;
  });
  $('#menu-q').addEventListener('input', gambarMenu);
  $('#menu-cat').addEventListener('change', gambarMenu);
  async function handleCategoryListClick(e, type) {
    if (preview) return;
    const row = e.target.closest('[data-category-type="' + type + '"]');
    const act = e.target.closest('[data-cat-act]')?.dataset.catAct;
    if (!row || !act) return;
    const categoryName = row.dataset.category;
    const isBlog = type === 'blog';
    const noun = isBlog ? 'artikel' : 'menu';
    if (act === 'edit') {
      editKategori(categoryName, type);
      return;
    }
    if (act !== 'delete') return;
    const usedCount = isBlog
      ? postCategoryCounts.get(categoryName) || 0
      : menu.filter(item => String(item.kategori || '').trim() === categoryName).length;
    if (usedCount > 0) {
      toast(`Kategori "${categoryName}" masih dipakai ${usedCount} ${noun}. Ubah kategori ${noun} tersebut lebih dulu.`, true);
      return;
    }
    if (!confirm('Hapus kategori "' + categoryName + '"?')) return;
    const nextCategories = categoryList(type).filter(category => category !== categoryName);
    const settingKey = isBlog ? 'post_categories' : 'menu_categories';
    try {
      const { error } = await sb.from('settings').upsert({
        key: settingKey,
        value: JSON.stringify(nextCategories),
      });
      if (error) throw error;
      if (isBlog) {
        postCategories = nextCategories;
        settings.post_categories = JSON.stringify(nextCategories);
        if (postCategory === categoryName) {
          postCategory = '';
          postOffset = 0;
        }
      } else {
        menuCategories = nextCategories;
        settings.menu_categories = JSON.stringify(nextCategories);
        if ($('#menu-cat').value === categoryName) $('#menu-cat').value = 'Semua';
      }
      if (editingCategoryType === type && editingCategory === categoryName) resetCategoryForm(type);
      toast('Kategori dihapus.');
      if (isBlog) gambarPosts();
      else gambarMenu();
      gambarKategori();
    } catch (error) {
      toast(pesan(error), true);
    }
  }
  $('#menu-categories-list').addEventListener('click', e => handleCategoryListClick(e, 'menu'));
  $('#post-categories-list').addEventListener('click', e => handleCategoryListClick(e, 'blog'));

  function bindCategoryForm(type) {
    const form = categoryForm(type);
    const formElement = $('#form-' + (type === 'blog' ? 'post-category' : 'category'));
    form.cancel.addEventListener('click', () => resetCategoryForm(type));
    formElement.addEventListener('submit', async e => {
      e.preventDefault();
      const name = form.name.value.trim();
      if (!name) return setErr(form.error, 'Nama kategori wajib diisi.');
      if (name.length > 40) return setErr(form.error, 'Nama kategori maksimal 40 karakter.');
      if (preview) return setErr(form.error, 'Pengelolaan kategori memerlukan koneksi Supabase.');
      const wasEditing = editingCategoryType === type && !!editingCategory;
      const oldCategory = wasEditing ? editingCategory : '';
      if (wasEditing && name === oldCategory) {
        resetCategoryForm(type);
        return;
      }
      const categories = categoryList(type);
      const duplicate = categories.some(category =>
        category.toLowerCase() === name.toLowerCase()
        && (!wasEditing || category.toLowerCase() !== oldCategory.toLowerCase()));
      if (duplicate) return setErr(form.error, 'Kategori tersebut sudah ada.');
      const nextCategories = wasEditing
        ? [...new Set(categories.map(category => category === oldCategory ? name : category))]
        : [...categories, name];
      const isBlog = type === 'blog';
      const settingKey = isBlog ? 'post_categories' : 'menu_categories';
      form.save.disabled = true;
      setErr(form.error, '');
      try {
        if (wasEditing && isBlog && (postCategoryCounts.get(oldCategory) || 0) > 0) {
          const { error } = await sb.from('posts').update({ kategori: name }).eq('kategori', oldCategory);
          if (error) throw error;
          posts.forEach(post => {
            if (String(post.kategori || '').trim() === oldCategory) post.kategori = name;
          });
          postCategoryCounts.set(name, (postCategoryCounts.get(name) || 0) + postCategoryCounts.get(oldCategory));
          postCategoryCounts.delete(oldCategory);
        } else if (wasEditing && menu.some(item => String(item.kategori || '').trim() === oldCategory)) {
          const { error } = await sb.from('menu_items').update({ kategori: name }).eq('kategori', oldCategory);
          if (error) throw error;
          menu.forEach(item => {
            if (String(item.kategori || '').trim() === oldCategory) item.kategori = name;
          });
        }
        const { error } = await sb.from('settings').upsert({
          key: settingKey,
          value: JSON.stringify(nextCategories),
        });
        if (error) throw error;
        if (isBlog) {
          postCategories = nextCategories;
          settings.post_categories = JSON.stringify(nextCategories);
          if (wasEditing && postCategory === oldCategory) postCategory = name;
        } else {
          menuCategories = nextCategories;
          settings.menu_categories = JSON.stringify(nextCategories);
          if (wasEditing && $('#menu-cat').value === oldCategory) $('#menu-cat').value = name;
        }
        resetCategoryForm(type);
        toast(wasEditing ? 'Kategori diperbarui.' : 'Kategori ditambahkan.');
        if (isBlog) gambarPosts();
        else gambarMenu();
        gambarKategori();
      } catch (error) {
        setErr(form.error, pesan(error));
      } finally {
        form.save.disabled = false;
      }
    });
  }
  bindCategoryForm('menu');
  bindCategoryForm('blog');

  $('#menu-list').addEventListener('click', async e => {
    if (preview) return;
    const row = e.target.closest('.row'); if (!row) return;
    const item = menu.find(m => m.id === Number(row.dataset.id)); if (!item) return;
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'edit') location.href = 'menu-editor.php?id=' + encodeURIComponent(item.id);
    if (act === 'hapus' && confirm('Hapus "' + item.nama + '"? Tindakan ini tidak bisa dibatalkan.')) {
      try {
        const { error } = await sb.from('menu_items').delete().eq('id', item.id);
        if (error) throw error;
        toast('Menu dihapus.'); muatSemua();
      } catch (error) {
        toast(pesan(error), true);
      }
    }
  });
  $('#menu-list').addEventListener('change', async e => {
    if (preview) return;
    if (e.target.dataset.act !== 'toggle') return;
    const row = e.target.closest('.row'); const id = Number(row.dataset.id);
    try {
      const { error } = await sb.from('menu_items').update({ tersedia: e.target.checked }).eq('id', id);
      if (error) throw error;
      toast(e.target.checked ? 'Menu ditampilkan.' : 'Menu disembunyikan.'); muatSemua();
    } catch (error) {
      e.target.checked = !e.target.checked;
      toast(pesan(error), true);
    }
  });

  // ── Blog ───────────────────────────────────────────────
  function gambarPosts() {
    const categorySelect = $('#post-category');
    categorySelect.innerHTML = '<option value="">Semua kategori</option>' +
      postCategories.map(category => `<option value="${esc(category)}">${esc(category)}</option>`).join('');
    categorySelect.value = postCategory;
    $('#post-limit').value = String(postLimit);
    $('#post-offset').value = String(postOffset);
    const filteredPreview = preview && postCategory ? posts.filter(post => post.kategori === postCategory) : posts;
    const pageTotal = preview ? filteredPreview.length : postTotal;
    const pagePosts = preview ? filteredPreview.slice(postOffset, postOffset + postLimit) : posts;
    $('#post-page-info').textContent = pageTotal
      ? `${postOffset + 1}–${Math.min(postOffset + postLimit, pageTotal)} dari ${pageTotal}`
      : '0 artikel tersimpan';
    $('#post-prev').disabled = postOffset <= 0;
    $('#post-next').disabled = postOffset + postLimit >= pageTotal;
    $('#post-offset-apply').disabled = !preview && !!postsLoadError;

    const renderRows = items => `<div class="rows">${items.map((p, i) => `
      <div class="row${p.terbit ? '' : ' off'}" data-id="${p.id}">
        <div class="thumb ${PH[i % 3]}">${p.foto ? `<img alt="" loading="lazy" src="${esc(p.foto)}" onerror="this.remove()">` : '<svg class="ico"><use href="#i-file"/></svg>'}</div>
        <div class="row-main"><h3>${esc(p.judul)} <span class="pill ${p.terbit ? 'live' : 'draft'}">${p.terbit ? 'Terbit' : 'Draf'}</span>${p.kategori ? ` <span class="pill">${esc(p.kategori)}</span>` : ''}</h3><p>${esc(p.ringkasan || 'Tanpa ringkasan')}</p></div>
        <span class="price is-empty">${esc(new Date(p.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }))}</span>
        <div class="row-act">
          ${p.terbit && !preview ? `<a class="icon-btn" href="${esc(SITE)}/artikel.php?slug=${encodeURIComponent(p.slug)}" target="_blank" rel="noopener" aria-label="Lihat di situs"><svg class="ico"><use href="#i-ext"/></svg></a>` : ''}
          <button class="icon-btn" type="button" data-act="edit" aria-label="Ubah ${esc(p.judul)}"><svg class="ico"><use href="#i-edit"/></svg></button>
          <button class="icon-btn danger" type="button" data-act="hapus" aria-label="Hapus ${esc(p.judul)}"><svg class="ico"><use href="#i-trash"/></svg></button>
        </div>
      </div>`).join('')}</div>`;
    const savedBlock = pagePosts.length
      ? renderRows(pagePosts)
      : `<div class="card empty"><h3>${postsLoadError ? 'Gagal memuat artikel' : 'Belum ada artikel tersimpan'}</h3><p>${postsLoadError ? `Artikel tidak bisa dimuat: ${esc(postsLoadError)}` : 'Belum ada artikel tersimpan pada kategori ini.'}</p></div>`;
    const loadNote = postsLoadError && pagePosts.length
      ? `<p class="msg warn">Artikel tidak bisa dimuat sepenuhnya: ${esc(postsLoadError)}</p>`
      : '';
    $('#post-list').innerHTML = loadNote + savedBlock;
  }

  $('#post-category').addEventListener('change', async e => {
    postCategory = e.target.value;
    postOffset = 0;
    await muatSemua();
  });
  $('#post-limit').addEventListener('change', async e => {
    postLimit = Math.max(1, parseInt(e.target.value, 10) || 10);
    postOffset = 0;
    await muatSemua();
  });
  $('#post-offset-apply').addEventListener('click', async () => {
    postOffset = Math.max(0, parseInt($('#post-offset').value, 10) || 0);
    await muatSemua();
  });
  $('#post-prev').addEventListener('click', async () => {
    if (postOffset <= 0) return;
    postOffset = Math.max(0, postOffset - postLimit);
    await muatSemua();
  });
  $('#post-next').addEventListener('click', async () => {
    if (postOffset + postLimit >= postTotal) return;
    postOffset += postLimit;
    await muatSemua();
  });

  $('#btn-post-new').addEventListener('click', e => {
    if (preview || postsLoadError) {
      e.preventDefault();
      toast(preview
        ? 'Supabase harus dikonfigurasi agar artikel yang disimpan tampil di situs publik.'
        : 'Artikel belum dapat dimuat. Periksa koneksi sebelum membuat artikel baru.');
    }
  });

  $('#post-list').addEventListener('click', async e => {
    const row = e.target.closest('.row'); if (!row) return;
    const p = posts.find(x => x.id === Number(row.dataset.id)); if (!p) return;
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'edit') {
      location.href = 'editor.php?id=' + encodeURIComponent(p.id);
      return;
    }
    if (act === 'hapus' && confirm('Hapus artikel "' + p.judul + '"? Tindakan ini tidak bisa dibatalkan.')) {
      if (preview) {
        toast('Supabase harus dikonfigurasi agar perubahan artikel tersimpan untuk situs publik.', true);
        return;
      }
      try {
        const { error } = await sb.from('posts').delete().eq('id', p.id);
        if (error) throw error;
        toast('Artikel dihapus.'); muatSemua();
      } catch (error) {
        toast(pesan(error), true);
      }
    }
  });

  $('#form-user-create').addEventListener('submit', async e => {
    e.preventDefault();
    const username = $('#user-new-username').value.trim().toLowerCase();
    const name = $('#user-new-name').value.trim();
    const password = $('#user-new-password').value;
    setErr($('#user-create-error'), '');
    if (!username || !name) return setErr($('#user-create-error'), 'Username dan nama wajib diisi.');
    if (password.length < 8) return setErr($('#user-create-error'), 'Password minimal 8 karakter.');
    const button = $('#user-create-submit');
    button.disabled = true;
    try {
      await apiPengguna('POST', '', { username, name, password });
      $('#form-user-create').reset();
      toast('Akun admin ditambahkan.');
      await muatPengguna();
    } catch (error) {
      setErr($('#user-create-error'), pesan(error));
    } finally {
      button.disabled = false;
    }
  });
  $('#users-list').addEventListener('click', async e => {
    const row = e.target.closest('[data-user-id]');
    const action = e.target.closest('[data-user-act]')?.dataset.userAct;
    if (!row || !action) return;
    const user = adminUsers.find(item => item.id === row.dataset.userId);
    if (!user) return;
    if (action === 'edit') return editPengguna(user);
    if (action === 'delete' && !user.protected && user.id !== currentUserId
      && confirm('Hapus akun "' + user.username + '"? Akun ini tidak bisa login lagi.')) {
      try {
        await apiPengguna('DELETE', '?id=' + encodeURIComponent(user.id), null);
        toast('Akun admin dihapus.');
        await muatPengguna();
      } catch (error) {
        pesanPengguna(pesan(error), true);
      }
    }
  });
  $('#form-user-edit').addEventListener('submit', async e => {
    e.preventDefault();
    const username = $('#user-edit-username').value.trim().toLowerCase();
    const name = $('#user-edit-name').value.trim();
    const password = $('#user-edit-password').value;
    setErr($('#user-edit-error'), '');
    if (!username) return setErr($('#user-edit-error'), 'Username wajib diisi.');
    if (!name) return setErr($('#user-edit-error'), 'Nama wajib diisi.');
    if (password && password.length < 8) return setErr($('#user-edit-error'), 'Password baru minimal 8 karakter.');
    const button = $('#user-edit-submit');
    button.disabled = true;
    try {
      await apiPengguna('PUT', '?id=' + encodeURIComponent(editingUserId), { username, name, password });
      $('#dlg-user').close();
      toast(password ? 'Username, nama, dan password akun diperbarui.' : 'Username dan nama akun diperbarui.');
      await muatPengguna();
    } catch (error) {
      setErr($('#user-edit-error'), pesan(error));
    } finally {
      button.disabled = false;
    }
  });

  // ── Pengaturan ─────────────────────────────────────────
  function isiPengaturan() {
    $('#set-wa').value = settings.wa_number || '';
    $('#set-buka').value = settings.jam_buka || '';
    $('#set-tutup').value = settings.jam_tutup || '';
  }
  $('#form-settings').addEventListener('submit', async e => {
    e.preventDefault();
    const wa = $('#set-wa').value.replace(/\D/g, '');
    const buka = parseInt($('#set-buka').value, 10), tutup = parseInt($('#set-tutup').value, 10);
    if (!/^62\d{8,13}$/.test(wa)) return toast('Nomor WhatsApp harus diawali 62 (mis. 6282137505030).', true);
    if (!(buka >= 0 && buka <= 23 && tutup >= 1 && tutup <= 24 && tutup > buka)) return toast('Jam buka/tutup tidak valid.', true);
    const { error } = await sb.from('settings').upsert([
      { key: 'wa_number', value: wa }, { key: 'jam_buka', value: String(buka) }, { key: 'jam_tutup', value: String(tutup) },
    ]);
    if (error) return toast(pesan(error), true);
    toast('Pengaturan disimpan.'); muatSemua();
  });
  // ── Login / sesi ───────────────────────────────────────
  async function masuk(session) {
    currentUserId = session.user.id || '';
    const userMetadata = session.user.user_metadata || {};
    $('#user-email').textContent = userMetadata.name || userMetadata.full_name || userMetadata.username || session.user.email || '';
    tampilkan('app');
    buka(location.hash.slice(1));
    await muatSemua();
  }
  function init() {
    $$('[data-site]').forEach(l => {
      if (cfg.siteUrl && /^https?:\/\//i.test(cfg.siteUrl)) l.href = SITE;
      else if (preview && isLocal) l.href = SITE + '/index.php';
      else l.hidden = true;
    });
    if (preview) {
      document.body.classList.add('preview-mode');
      $('#preview-banner').hidden = false;
      $('#user-email').textContent = 'Pratinjau lokal · hanya lihat';
      $('#btn-logout').hidden = true;
      ['#btn-menu-new', '#btn-post-new'].forEach(s => { $(s).disabled = true; });
      $('#form-category').querySelectorAll('input, button').forEach(el => { el.disabled = true; });
      $('#form-post-category').querySelectorAll('input, button').forEach(el => { el.disabled = true; });
      $$('#form-settings input, #form-settings button')
        .forEach(el => { el.disabled = true; });
      tampilkan('app');
      buka(location.hash.slice(1));
      muatSemua();
      return;
    }
    if (!configured || !window.supabase) {
      location.replace('login.php');
      return;
    }
    sb = window.supabase.createClient(cfg.url, cfg.anonKey);
    sb.auth.getSession().then(({ data }) => data.session ? masuk(data.session) : location.replace('login.php'));
    sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') location.replace('login.php'); });
  }
  $('#btn-logout').addEventListener('click', async () => {
    if (sb) await sb.auth.signOut();
    location.replace('login.php');
  });
  $$('[data-password-toggle]').forEach(button => button.addEventListener('click', () => {
    const control = button.closest('.password-control');
    const input = control.querySelector('input');
    const icon = button.querySelector('use');
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(visible));
    button.setAttribute('aria-label', visible ? 'Sembunyikan sandi' : 'Tampilkan sandi');
    icon.setAttribute('href', visible ? '#i-eye-off' : '#i-eye');
  }));
  window.addEventListener('hashchange', () => { if (!$('#view-app').hidden) buka(location.hash.slice(1)); });

  init();
})();
