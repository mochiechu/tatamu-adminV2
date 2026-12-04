<?php require_once __DIR__ . '/includes/paths.php'; ?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <base href="<?= tatamu_url('') ?>">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#f7f3ec">
  <title>Editor Artikel — Tatamu Cafe &amp; Gelato</title>
  <link rel="icon" type="image/png" href="<?= tatamu_url('assets/favicon.png') ?>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="<?= tatamu_url('css/admin.css') ?>?v=<?= (int)filemtime(__DIR__ . '/css/admin.css') ?>">
</head>
<body>
  <main class="editor-page">
    <header class="editor-top">
      <a class="muted small" href="index.php#blog">← Kembali ke daftar artikel</a>
      <img src="<?= tatamu_url('assets/logo-tatamu-horizontal-espresso.webp') ?>" alt="TATAMU" width="150" height="40">
    </header>
    <p class="msg warn preview-banner" id="preview-banner" hidden>Supabase perlu dikonfigurasi agar artikel yang ditulis dapat disimpan dan tampil di situs publik.</p>
    <section class="editor-layout">
      <div class="page-head">
        <div><h1 id="editor-title">Tulis artikel</h1><p>Atur isi, tampilan, foto, dan status artikel.</p></div>
      </div>
      <form class="card article-form" id="form-post" novalidate>
        <div class="article-fields">
          <label class="field article-wide"><span>Judul</span><input type="text" id="p-judul" required maxlength="160"></label>
          <label class="field"><span>Kategori</span><input type="text" id="p-kategori" list="pkat-list" maxlength="30" placeholder="Menu, Gelato, Workspace"><datalist id="pkat-list"><option value="Menu"><option value="Gelato"><option value="Workspace"><option value="Cerita"><option value="Info"></datalist></label>
          <label class="field"><span>Waktu baca (menit)</span><input type="number" id="p-menit" min="1" max="60" value="3"></label>
          <label class="field"><span>Alamat artikel (slug)</span><input type="text" id="p-slug" maxlength="80" placeholder="otomatis dari judul"><small>Dipakai di tautan. Huruf kecil, angka, dan tanda minus.</small></label>
          <label class="field"><span>Ringkasan</span><input type="text" id="p-ring" maxlength="180" placeholder="Ringkasan singkat yang tampil di kartu artikel"></label>
        </div>
        <div class="field"><span>Foto sampul</span>
          <div class="photo-field">
            <div class="photo-prev" id="p-prev">Belum ada foto</div>
            <div class="photo-ctl">
              <label class="btn ghost sm file-btn">Pilih foto<input type="file" id="p-file" accept="image/*"></label>
              <button class="btn danger sm" type="button" id="p-foto-hapus" hidden>Hapus foto</button>
              <small id="p-up">Foto otomatis dikecilkan agar tetap cepat.</small>
            </div>
          </div>
        </div>
        <div class="field">
          <span>Isi artikel</span>
          <div class="rich-toolbar" role="toolbar" aria-label="Format tulisan">
            <label class="field toolbar-select"><span>Jenis tulisan</span><select id="font-family"><option value="">Font</option><option>Hanken Grotesk</option><option>Young Serif</option><option>Arial</option><option>Georgia</option><option>Times New Roman</option><option>Verdana</option><option>Courier New</option></select></label>
            <label class="field toolbar-select"><span>Ukuran</span><select id="font-size"><option value="">Ukuran</option><option value="10px">10</option><option value="12px">12</option><option value="14px">14</option><option value="16px">16</option><option value="18px">18</option><option value="20px">20</option><option value="24px">24</option><option value="28px">28</option><option value="32px">32</option><option value="36px">36</option><option value="48px">48</option><option value="64px">64</option><option value="72px">72</option></select></label>
            <button type="button" data-command="bold" aria-label="Tebal"><b>B</b></button>
            <button type="button" data-command="italic" aria-label="Miring"><i>I</i></button>
            <button type="button" data-command="underline" aria-label="Garis bawah"><u>U</u></button>
            <button type="button" data-command="strikeThrough" aria-label="Coret"><s>S</s></button>
            <label class="color-tool" title="Warna teks">Teks <input type="color" id="font-color" value="#2a1f1a" aria-label="Warna teks"></label>
            <label class="color-tool" title="Warna sorot">Sorot <input type="color" id="highlight-color" value="#f6efd9" aria-label="Warna sorot"></label>
            <select id="block-format" aria-label="Gaya paragraf"><option value="p">Paragraf</option><option value="h2">Judul besar</option><option value="h3">Subjudul</option><option value="h4">Subjudul kecil</option><option value="blockquote">Kutipan</option></select>
            <button type="button" data-command="insertUnorderedList" aria-label="Daftar titik">• Daftar</button>
            <button type="button" data-command="insertOrderedList" aria-label="Daftar angka">1. Daftar</button>
            <button type="button" data-command="justifyLeft" aria-label="Rata kiri">Kiri</button>
            <button type="button" data-command="justifyCenter" aria-label="Rata tengah">Tengah</button>
            <button type="button" data-command="justifyRight" aria-label="Rata kanan">Kanan</button>
            <button type="button" data-command="justifyFull" aria-label="Rata penuh">Rata penuh</button>
            <button type="button" id="insert-link">Tambah tautan</button>
            <button type="button" data-command="unlink">Hapus tautan</button>
            <button type="button" data-command="removeFormat">Hapus format</button>
          </div>
          <div class="rich-editor" id="post-content" contenteditable="true" role="textbox" aria-label="Isi artikel" aria-multiline="true" data-placeholder="Mulai tulis artikel di sini..."></div>
          <small>Pilih teks lalu gunakan toolbar. Format yang dipilih akan terlihat di pratinjau dan artikel.</small>
        </div>
        <div class="article-preview-actions"><button class="btn ghost sm" type="button" id="toggle-preview">Lihat pratinjau</button></div>
        <div class="preview article-preview" id="post-preview" hidden></div>
        <label class="check"><input type="checkbox" id="p-terbit">Terbitkan artikel</label>
        <p class="msg err" id="p-err" role="alert" hidden></p>
        <div class="editor-actions">
          <button class="btn ghost" type="button" id="save-draft">Simpan draf</button>
          <button class="btn" type="submit" id="save-post">Simpan artikel</button>
        </div>
      </form>
    </section>
  </main>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
  <script src="<?= tatamu_url('api/supabase-config.php') ?>"></script>
  <script src="<?= tatamu_url('js/tatamu-data.js') ?>"></script>
  <script src="<?= tatamu_url('js/editor.js') ?>?v=<?= (int)filemtime(__DIR__ . '/js/editor.js') ?>"></script>
</body>
</html>
