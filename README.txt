TATAMU ADMIN PANEL

STRUKTUR ADMIN
- Halaman PHP: index.php, login.php, editor.php
- css/: stylesheet admin
- js/: dashboard, login, editor
- api/: login dan pengelolaan akun admin
- assets/: favicon, logo, dan font yang diperlukan halaman admin agar asetnya ikut tersimpan bersama folder admin.
- config/: contoh konfigurasi Supabase admin; secrets.php lokal tidak boleh di-commit.
- includes/paths.php: pembentuk path admin untuk instalasi di root maupun subfolder.
- .htaccess: pengaturan akses folder admin
- js/tatamu-data.js dan api/supabase-config.php: salinan dependency yang diperlukan agar folder ini bisa menjadi root project Vercel tersendiri.

HALAMAN
- Dashboard: /admin/
- Login: /admin/login.php
- Tulis/edit artikel: /admin/editor.php

WAMP LOKAL
Buka http://localhost/tatamu-php-supabase/admin/ untuk mencoba tampilan.
Tanpa konfigurasi Supabase, halaman admin hanya pratinjau baca. Artikel/menu tidak bisa disimpan
ke situs publik sebelum admin dan situs memakai konfigurasi project Supabase yang sama.

SETUP SUPABASE
1. Buat project di supabase.com.
2. Dari repository utama TATAMU (bukan folder admin yang berdiri sendiri), jalankan
   database/schema.sql lewat SQL Editor.
3. Authentication -> Users -> Add user untuk membuat akun admin. Matikan pendaftaran umum
   di Authentication -> Sign In / Providers.
4. Salin config/secrets.example.php menjadi config/secrets.php, lalu isi url, anon_key, site_url,
   service_role_key, dan admin_manager_email. Email pengelola harus sama dengan email akun admin
   utama yang sudah dibuat di Supabase. Isi admin_manager_username dengan username untuk pengelola
   utama; jika kosong, bagian sebelum @ pada email dipakai sebagai username awal.
5. service_role_key hanya dipakai server PHP untuk API pengelolaan akun. Jangan letakkan di
   JavaScript, jangan kirim ke browser, dan jangan commit config/secrets.php.
6. Buka /admin/login.php dan masuk dengan username pengelola utama serta password akun Supabase.
7. Menu Akun admin bisa menambah akun username/password, mengubah username/nama/password, dan
   menghapus akun lain. Akun pengelola utama dan akun yang sedang dipakai tidak bisa dihapus.
   Akun baru memakai alamat internal yang tidak menerima email; password akun diatur ulang oleh
   pengelola melalui menu ini. Akun lama yang belum punya username dapat masuk memakai bagian
   sebelum @ pada email sampai username-nya diperbarui di menu Akun admin.

Menu yang ditambah atau diedit dari admin disimpan ke tabel Supabase `menu_items`, yang juga
dibaca situs publik. Tidak ada daftar menu bawaan; menu kosong berarti halaman publik juga kosong.
Untuk mengosongkan seluruh menu dan blog lama sebelum mulai ulang, jalankan
`database/reset-menu-blog.sql` satu kali melalui SQL Editor Supabase.
Admin dan situs publik harus memakai project Supabase yang sama agar perubahan tersinkron.
Tambah atau ubah menu membuka halaman editor tersendiri, bukan dialog mengambang.

Artikel yang ditulis dari admin disimpan ke tabel Supabase `posts`, yang juga dibaca situs publik.
Hanya artikel dengan status Terbit yang tampil di Blog, halaman artikel, dan ringkasan Blog beranda.
Draf hanya terlihat di admin.

Editor artikel memakai TinyMCE 8.11.1 yang dibundel lokal dengan lisensi GPLv2+. Toolbar mendukung
heading, pemformatan teks, alignment, daftar, tautan, gambar, tabel, undo/redo, serta pengeditan
langsung. Isi artikel disimpan sebagai HTML yang disanitasi; gambar isi artikel dikecilkan ke WebP
dan diunggah ke bucket Supabase `tatamu`. Distribusi TinyMCE dan lisensinya ada di `assets/tinymce/`;
pastikan distribusi aplikasi mematuhi GPLv2+ TinyMCE.
Foto sampul, pratinjau, draf, dan terbitkan tetap tersedia.
Daftar Blog admin dapat difilter berdasarkan kategori dan memakai limit/offset untuk berpindah halaman.
Kategori blog dikelola di halaman Kategori dan tersedia sebagai pilihan di editor artikel.
Kategori yang dipilih disimpan pada kolom `posts.kategori`, yang dibaca situs publik untuk menampilkan
label dan filter kategori di halaman Blog.
Di Menu, tombol Tambah kategori menyimpan kategori baru agar bisa dipilih saat membuat menu.
Daftar kategori disimpan pada tabel settings yang sudah ada, jadi tidak perlu migrasi database tambahan.

Ganti password tersedia dari halaman login admin. Masukkan username, password lama, lalu password
baru; password lama diverifikasi sebelum perubahan dikirim ke Supabase.

HARGA HOT / ICE
Menu punya dua kolom harga. "Harga / Hot" untuk harga biasa atau panas, "Harga Ice" untuk versi dingin.
Keduanya terisi -> situs menampilkan "Hot Rp 15.000 · Ice Rp 18.000". Hanya Ice terisi -> "Ice Rp 24.000".

DEPLOY ADMIN TERPISAH DI VERCEL
1. Import repository atau folder admin sebagai project Vercel tersendiri.
2. Jika memakai repository utama, atur Root Directory ke admin.
3. File vercel.json, Dockerfile.vercel, dan docker-entrypoint.sh di folder ini menyiapkan PHP + Apache.
4. Isi Environment Variables: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
   ADMIN_MANAGER_EMAIL, dan SITE_URL. ADMIN_MANAGER_USERNAME bersifat opsional.
5. Untuk lokal, salin config/secrets.example.php ke config/secrets.php. Jika berada dalam project
   utama yang memiliki config root, admin memakai konfigurasi root; deploy admin mandiri memakai
   konfigurasi lokal atau environment variables.
