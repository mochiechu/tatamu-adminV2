<?php require_once __DIR__ . '/includes/paths.php'; ?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <base href="<?= tatamu_url('') ?>">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#f7f3ec">
  <title>Tambah Menu — Tatamu Cafe &amp; Gelato</title>
  <link rel="icon" type="image/png" href="<?= tatamu_url('assets/favicon.png') ?>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="<?= tatamu_url('css/admin.css') ?>?v=<?= (int)filemtime(__DIR__ . '/css/admin.css') ?>">
</head>
<body>
  <svg class="sprite" aria-hidden="true" focusable="false">
    <symbol id="i-plus" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="M12 5v14"/></symbol>
    <symbol id="i-image" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></symbol>
    <symbol id="i-x" viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></symbol>
  </svg>
  <main class="editor-page menu-editor-page">
    <header class="editor-top">
      <a class="muted small" href="index.php#menu">← Kembali ke daftar menu</a>
      <img src="assets/logo-tatamu-horizontal-espresso.webp" alt="TATAMU" width="150" height="40">
    </header>
    <section>
      <div class="page-head editor-page-head">
        <div><h1 id="m-editor-title">Tambah menu</h1><p>Atur nama, kategori, harga, dan foto menu.</p></div>
      </div>
      <form class="card menu-form" id="form-menu">
        <div class="grid2">
          <label class="field"><span>Nama menu</span><input type="text" id="m-nama" required maxlength="80"></label>
          <div class="field">
            <label class="field-label" for="m-kategori">Kategori</label>
            <div class="select-with-action">
              <select id="m-kategori" required disabled><option value="">Memuat kategori…</option></select>
              <button class="btn ghost sm" type="button" id="m-cat-new" disabled><svg class="ico"><use href="#i-plus"/></svg>Tambah</button>
            </div>
            <small id="m-cat-hint">Pilih kategori menu, atau tambah kategori baru.</small>
          </div>
        </div>
        <label class="field"><span>Deskripsi singkat</span><input type="text" id="m-desk" maxlength="140" placeholder="Boleh dikosongkan"></label>
        <div class="grid2">
          <label class="field"><span>Harga / Hot (Rp)</span><input type="number" id="m-harga" min="0" step="500" value="0"><small>Harga biasa, atau harga panas kalau menu punya 2 pilihan.</small></label>
          <label class="field"><span>Harga Ice (Rp)</span><input type="number" id="m-ice" min="0" step="500" value="0"><small>Isi hanya kalau ada versi dingin. 0 = tidak ada.</small></label>
        </div>
        <label class="field"><span>Label kecil</span><input type="text" id="m-tag" list="tag-list" maxlength="20" placeholder="Favorit, Baru, ..."><datalist id="tag-list"><option value="Favorit"><option value="Baru"><option value="Terlaris"><option value="Musiman"></datalist></label>
        <div class="field"><span>Foto</span>
          <div class="photo-field">
            <div class="photo-prev" id="m-prev">Belum ada foto</div>
            <div class="photo-ctl">
              <label class="btn ghost sm file-btn"><svg class="ico"><use href="#i-image"/></svg>Unggah foto<input type="file" id="m-file" accept="image/*" disabled></label>
              <button class="btn danger sm" type="button" id="m-foto-hapus" hidden>Hapus foto</button>
              <small id="m-up">Otomatis dikecilkan agar situs tetap cepat.</small>
            </div>
          </div>
        </div>
        <div class="grid2">
          <label class="field"><span>Urutan tampil</span><input type="number" id="m-urutan" step="1"><small>Angka kecil tampil lebih dulu.</small></label>
          <label class="check menu-available"><input type="checkbox" id="m-tersedia" checked>Tersedia (tampil di situs)</label>
        </div>
        <p class="msg err" id="m-err" role="alert" hidden></p>
        <div class="editor-actions">
          <a class="btn ghost" href="index.php#menu">Batal</a>
          <button class="btn" type="submit" id="m-save" disabled>Simpan menu</button>
        </div>
      </form>
    </section>
  </main>
  <dialog id="dlg-category" aria-labelledby="dlg-category-title">
    <form class="dlg" id="form-category" novalidate>
      <div class="dlg-head"><h2 id="dlg-category-title">Tambah kategori menu</h2><button class="icon-btn" type="button" data-close aria-label="Tutup"><svg class="ico"><use href="#i-x"/></svg></button></div>
      <label class="field"><span>Nama kategori</span><input type="text" id="category-name" required maxlength="40" placeholder="Contoh: Minuman"></label>
      <p class="msg err" id="category-error" role="alert" hidden></p>
      <div class="dlg-foot"><button class="btn ghost" type="button" data-close>Batal</button><button class="btn" type="submit" id="category-save">Tambah kategori</button></div>
    </form>
  </dialog>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
  <script src="<?= tatamu_url('api/supabase-config.php') ?>"></script>
  <script src="<?= tatamu_url('js/menu-editor.js') ?>?v=<?= (int)filemtime(__DIR__ . '/js/menu-editor.js') ?>"></script>
</body>
</html>
