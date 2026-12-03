<?php require_once __DIR__ . '/includes/paths.php'; ?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <base href="<?= tatamu_url('') ?>">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#f7f3ec">
  <title>Masuk Admin — Tatamu Cafe &amp; Gelato</title>
  <link rel="icon" type="image/png" href="<?= tatamu_url('assets/favicon.png') ?>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="<?= tatamu_url('css/admin.css') ?>?v=<?= (int)filemtime(__DIR__ . '/css/admin.css') ?>">
</head>
<body>
  <svg class="sprite" aria-hidden="true" focusable="false">
    <symbol id="i-eye" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></symbol>
    <symbol id="i-eye-off" viewBox="0 0 24 24"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a15.7 15.7 0 0 1-3.1 3.8"/><path d="M6.2 6.2A17 17 0 0 0 2 12s3.5 7 10 7a10.7 10.7 0 0 0 4.1-.8"/></symbol>
  </svg>
  <main class="login">
    <div class="login-card">
      <img src="<?= tatamu_url('assets/logo-tatamu-horizontal-espresso.webp') ?>" alt="TATAMU" width="170" height="46">
      <div>
        <h1>Masuk admin</h1>
        <p class="muted" style="margin-top:6px">Kelola menu, artikel blog, dan info Tatamu.</p>
      </div>
      <p class="msg warn" id="login-message" hidden></p>
      <form id="form-login" novalidate>
        <label class="field"><span>Username</span><input type="text" id="login-username" autocomplete="username" required maxlength="254"></label>
        <div class="field"><label class="field-label" for="login-pass">Password</label><div class="password-control"><input type="password" id="login-pass" autocomplete="current-password" required><button class="password-toggle" type="button" data-password-toggle aria-label="Tampilkan sandi" aria-pressed="false"><svg class="ico" aria-hidden="true"><use href="#i-eye"/></svg></button></div></div>
        <p class="msg err" id="login-err" role="alert" hidden></p>
        <button class="btn" type="submit" id="login-btn">Masuk</button>
      </form>
      <button class="login-extra-toggle" type="button" id="toggle-password-change" aria-expanded="false" aria-controls="form-password-change">Ganti password</button>
      <form id="form-password-change" autocomplete="off" novalidate hidden>
        <h2>Ganti password admin</h2>
        <p class="muted small">Masukkan username dan password lama untuk memverifikasi akun sebelum membuat password baru.</p>
        <label class="field"><span>Username</span><input type="text" id="change-username" autocomplete="username" required maxlength="254"></label>
        <div class="field"><label class="field-label" for="change-current-password">Password lama</label><div class="password-control"><input type="password" id="change-current-password" autocomplete="current-password" required><button class="password-toggle" type="button" data-password-toggle aria-label="Tampilkan sandi" aria-pressed="false"><svg class="ico" aria-hidden="true"><use href="#i-eye"/></svg></button></div></div>
        <div class="field"><label class="field-label" for="change-new-password">Password baru</label><div class="password-control"><input type="password" id="change-new-password" autocomplete="new-password" required minlength="8"><button class="password-toggle" type="button" data-password-toggle aria-label="Tampilkan sandi" aria-pressed="false"><svg class="ico" aria-hidden="true"><use href="#i-eye"/></svg></button></div><small>Minimal 8 karakter.</small></div>
        <div class="field"><label class="field-label" for="change-confirm-password">Ulangi password baru</label><div class="password-control"><input type="password" id="change-confirm-password" autocomplete="new-password" required minlength="8"><button class="password-toggle" type="button" data-password-toggle aria-label="Tampilkan sandi" aria-pressed="false"><svg class="ico" aria-hidden="true"><use href="#i-eye"/></svg></button></div></div>
        <p class="msg err" id="change-password-err" role="alert" hidden></p>
        <button class="btn" type="submit" id="change-password-btn">Simpan password baru</button>
      </form>
      <a class="muted small" id="site-home" href="../index.php">← Buka situs Tatamu</a>
      <a class="muted small" id="local-preview" href="index.php" hidden>Atau buka pratinjau lokal tanpa login</a>
    </div>
  </main>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
  <script src="<?= tatamu_url('api/supabase-config.php') ?>"></script>
  <script src="<?= tatamu_url('js/login.js') ?>?v=<?= (int)filemtime(__DIR__ . '/js/login.js') ?>"></script>
</body>
</html>
