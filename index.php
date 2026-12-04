<?php require_once __DIR__ . '/includes/paths.php'; ?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <base href="<?= tatamu_url('') ?>">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#f7f3ec">
  <title>Admin — Tatamu Cafe &amp; Gelato</title>
  <link rel="icon" type="image/png" href="<?= tatamu_url('assets/favicon.png') ?>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="<?= tatamu_url('css/admin.css') ?>?v=<?= (int)filemtime(__DIR__ . '/css/admin.css') ?>">
</head>
<body>

  <svg class="sprite" aria-hidden="true" focusable="false">
    <symbol id="i-home" viewBox="0 0 24 24"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></symbol>
    <symbol id="i-utensils" viewBox="0 0 24 24"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></symbol>
    <symbol id="i-file" viewBox="0 0 24 24"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></symbol>
    <symbol id="i-settings" viewBox="0 0 24 24"><path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></symbol>
    <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></symbol>
    <symbol id="i-out" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></symbol>
    <symbol id="i-plus" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="M12 5v14"/></symbol>
    <symbol id="i-edit" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/></symbol>
    <symbol id="i-trash" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></symbol>
    <symbol id="i-ext" viewBox="0 0 24 24"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></symbol>
    <symbol id="i-image" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></symbol>
    <symbol id="i-tag" viewBox="0 0 24 24"><path d="M20.59 13.41 11 3.83A2 2 0 0 0 9.59 3H4a1 1 0 0 0-1 1v5.59A2 2 0 0 0 3.59 11l9.58 9.59a2 2 0 0 0 2.83 0l4.59-4.59a2 2 0 0 0 0-2.59Z"/><circle cx="7.5" cy="7.5" r=".75"/></symbol>
    <symbol id="i-x" viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></symbol>
    <symbol id="i-eye" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></symbol>
    <symbol id="i-eye-off" viewBox="0 0 24 24"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a15.7 15.7 0 0 1-3.1 3.8"/><path d="M6.2 6.2A17 17 0 0 0 2 12s3.5 7 10 7a10.7 10.7 0 0 0 4.1-.8"/></symbol>
  </svg>

  <!-- ================= APLIKASI ================= -->
  <div class="shell" id="view-app" hidden>
    <aside class="side">
      <div class="side-logo">
        <img src="<?= tatamu_url('assets/logo-tatamu-horizontal.webp') ?>" alt="TATAMU" width="150" height="40">
        <small>Admin panel</small>
      </div>
      <nav class="nav" aria-label="Menu admin">
        <button type="button" data-nav="ringkasan"><svg class="ico"><use href="#i-home"/></svg>Ringkasan</button>
        <button type="button" data-nav="menu"><svg class="ico"><use href="#i-utensils"/></svg>Menu</button>
        <button type="button" data-nav="kategori"><svg class="ico"><use href="#i-tag"/></svg>Kategori</button>
        <button type="button" data-nav="blog"><svg class="ico"><use href="#i-file"/></svg>Blog</button>
        <button type="button" data-nav="pengaturan"><svg class="ico"><use href="#i-settings"/></svg>Pengaturan</button>
        <button type="button" data-nav="pengguna"><svg class="ico"><use href="#i-user"/></svg>Akun admin</button>
      </nav>
      <div class="side-foot">
        <p class="side-user" id="user-email"></p>
        <a href="#" data-site target="_blank" rel="noopener"><svg class="ico"><use href="#i-ext"/></svg><span class="lbl">Lihat situs</span></a>
        <button type="button" id="btn-logout"><svg class="ico"><use href="#i-out"/></svg><span class="lbl">Keluar</span></button>
      </div>
    </aside>

    <main class="main">
      <p class="msg warn preview-banner" id="preview-banner" hidden>Pratinjau hanya-baca: menu dan artikel publik ditampilkan, tetapi perubahan harus dilakukan melalui admin yang terhubung ke Supabase.</p>

      <!-- Ringkasan -->
      <section id="p-ringkasan" hidden>
        <div class="page-head"><div><h1>Ringkasan</h1><p>Selamat datang kembali. Ini kondisi situs Tatamu sekarang.</p></div></div>
        <div class="stats" id="stats"></div>
        <div class="card quick">
          <h2>Cara cepat</h2>
          <ol>
            <li><b>Menu</b>: tambah menu baru, isi harga, unggah foto. Matikan tombol hijau kalau menu sedang habis.</li>
            <li><b>Blog</b>: tulis artikel, simpan sebagai draf dulu, terbitkan kalau sudah siap.</li>
            <li><b>Pengaturan</b>: ganti nomor WhatsApp dan jam buka tanpa menyentuh kode.</li>
          </ol>
        </div>
      </section>

      <!-- Menu -->
      <section id="p-menu" hidden>
        <div class="page-head">
          <div><h1>Menu</h1><p>Yang aktif tampil di halaman Menu situs.</p></div>
          <div class="actions">
            <button class="btn" type="button" id="btn-menu-new"><svg class="ico"><use href="#i-plus"/></svg>Tambah menu</button>
          </div>
        </div>
        <div class="toolbar">
          <label class="field"><span>Cari</span><input type="search" id="menu-q" placeholder="Nama menu"></label>
          <label class="field sel"><span>Kategori</span><select id="menu-cat"></select></label>
        </div>
        <div id="menu-list"></div>
      </section>

      <section id="p-kategori" hidden>
        <div class="page-head">
          <div><h1>Kategori</h1><p>Tambah, ubah, dan hapus kategori menu maupun artikel blog.</p></div>
        </div>
        <div class="category-managers">
          <div class="category-manager">
            <form class="card category-form" id="form-category" novalidate>
              <h2 id="category-form-title">Kategori menu</h2>
              <label class="field"><span>Nama kategori menu</span><input type="text" id="category-name" required maxlength="40" placeholder="Contoh: Minuman"></label>
              <p class="msg err" id="category-error" role="alert" hidden></p>
              <div class="category-form-actions">
                <button class="btn ghost" type="button" id="category-cancel" hidden>Batal ubah</button>
                <button class="btn" type="submit" id="category-save">Tambah kategori</button>
              </div>
            </form>
            <div class="category-list-wrap">
              <h2>Daftar kategori menu</h2>
              <div class="category-list" id="menu-categories-list"></div>
            </div>
          </div>
          <div class="category-manager">
            <form class="card category-form" id="form-post-category" novalidate>
              <h2 id="post-category-form-title">Kategori blog</h2>
              <label class="field"><span>Nama kategori blog</span><input type="text" id="post-category-name" required maxlength="40" placeholder="Contoh: Cerita"></label>
              <p class="msg err" id="post-category-error" role="alert" hidden></p>
              <div class="category-form-actions">
                <button class="btn ghost" type="button" id="post-category-cancel" hidden>Batal ubah</button>
                <button class="btn" type="submit" id="post-category-save">Tambah kategori</button>
              </div>
            </form>
            <div class="category-list-wrap">
              <h2>Daftar kategori blog</h2>
              <div class="category-list" id="post-categories-list"></div>
            </div>
          </div>
        </div>
      </section>

      <!-- Blog -->
      <section id="p-blog" hidden>
        <div class="page-head">
          <div><h1>Blog</h1><p>Artikel terbit di halaman Blog publik.</p></div>
          <div class="actions">
            <a class="btn" id="btn-post-new" href="editor.php"><svg class="ico"><use href="#i-plus"/></svg>Tulis artikel</a>
          </div>
        </div>
        <div class="toolbar blog-toolbar">
          <label class="field sel"><span>Kategori artikel</span><select id="post-category"><option value="">Semua kategori</option></select></label>
          <label class="field sel post-limit"><span>Limit</span><select id="post-limit"><option value="10">10 artikel</option><option value="20">20 artikel</option><option value="50">50 artikel</option></select></label>
          <label class="field post-offset"><span>Offset</span><input type="number" id="post-offset" min="0" step="10" value="0"></label>
          <button class="btn ghost sm" type="button" id="post-offset-apply">Terapkan</button>
          <div class="post-pagination">
            <button class="btn ghost sm" type="button" id="post-prev">Sebelumnya</button>
            <span id="post-page-info" aria-live="polite"></span>
            <button class="btn ghost sm" type="button" id="post-next">Berikutnya</button>
          </div>
        </div>
        <div id="post-list"></div>
      </section>

      <!-- Pengaturan -->
      <section id="p-pengaturan" hidden>
        <div class="page-head"><div><h1>Pengaturan</h1><p>Info umum yang dipakai di seluruh situs.</p></div></div>
        <div class="stack">
          <form class="card settings-form" id="form-settings">
            <h2>Info kafe</h2>
            <div class="settings-fields">
              <label class="field settings-wide"><span>Nomor WhatsApp</span><input type="text" id="set-wa" inputmode="numeric" placeholder="6282137505030"><small>Format internasional, tanpa + dan spasi. Dipakai semua tombol WhatsApp.</small></label>
              <label class="field"><span>Jam buka</span><input type="number" id="set-buka" min="0" max="23" step="1"></label>
              <label class="field"><span>Jam tutup</span><input type="number" id="set-tutup" min="1" max="24" step="1"></label>
            </div>
            <small class="muted">Jam dalam WIB, format 24 jam (mis. 10 dan 23). Dipakai untuk status "Buka sekarang" di beranda.</small>
            <div class="settings-actions"><button class="btn" type="submit">Simpan pengaturan</button></div>
          </form>
        </div>
      </section>

      <section id="p-pengguna" hidden>
        <div class="page-head">
          <div><h1>Akun admin</h1><p>Tambah akun dengan username dan sandi, ubah username/nama/sandi, atau hapus akun.</p></div>
        </div>
        <p class="msg warn user-admin-message" id="users-message" hidden></p>
        <div class="user-admin-layout">
          <form class="card user-create-form" id="form-user-create" novalidate>
            <h2>Tambah akun admin</h2>
            <label class="field"><span>Username</span><input type="text" id="user-new-username" autocomplete="off" required minlength="3" maxlength="30" pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,29}"><small>3–30 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.</small></label>
            <label class="field"><span>Nama tampil</span><input type="text" id="user-new-name" autocomplete="off" required maxlength="100"></label>
            <div class="field"><label class="field-label" for="user-new-password">Password awal</label><div class="password-control"><input type="password" id="user-new-password" autocomplete="new-password" required minlength="8"><button class="password-toggle" type="button" data-password-toggle aria-label="Tampilkan sandi" aria-pressed="false"><svg class="ico" aria-hidden="true"><use href="#i-eye"/></svg></button></div><small>Minimal 8 karakter. Admin bisa menggantinya nanti.</small></div>
            <p class="msg err" id="user-create-error" role="alert" hidden></p>
            <div><button class="btn" type="submit" id="user-create-submit">Tambah akun</button></div>
          </form>
          <div class="user-list-wrap">
            <h2>Daftar akun</h2>
            <div id="users-list" class="rows"></div>
          </div>
        </div>
      </section>
    </main>
  </div>

  <dialog id="dlg-user" aria-labelledby="dlg-user-title">
    <form class="dlg" id="form-user-edit" novalidate>
      <div class="dlg-head"><h2 id="dlg-user-title">Edit akun admin</h2><button class="icon-btn" type="button" data-close aria-label="Tutup"><svg class="ico"><use href="#i-x"/></svg></button></div>
      <label class="field"><span>Username</span><input type="text" id="user-edit-username" required minlength="3" maxlength="30" pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,29}"></label>
      <label class="field"><span>Nama tampil</span><input type="text" id="user-edit-name" required maxlength="100"></label>
      <div class="field"><label class="field-label" for="user-edit-password">Password baru (opsional)</label><div class="password-control"><input type="password" id="user-edit-password" autocomplete="new-password" minlength="8"><button class="password-toggle" type="button" data-password-toggle aria-label="Tampilkan sandi" aria-pressed="false"><svg class="ico" aria-hidden="true"><use href="#i-eye"/></svg></button></div><small>Kosongkan jika password tidak ingin diubah. Minimal 8 karakter jika diisi.</small></div>
      <p class="msg err" id="user-edit-error" role="alert" hidden></p>
      <div class="dlg-foot"><button class="btn ghost" type="button" data-close>Batal</button><button class="btn" type="submit" id="user-edit-submit">Simpan perubahan</button></div>
    </form>
  </dialog>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
  <script src="<?= tatamu_url('api/supabase-config.php') ?>"></script>
  <script src="<?= tatamu_url('js/tatamu-data.js') ?>"></script>
  <script src="<?= tatamu_url('js/admin.js') ?>?v=<?= (int)filemtime(__DIR__ . '/js/admin.js') ?>"></script>
</body>
</html>
