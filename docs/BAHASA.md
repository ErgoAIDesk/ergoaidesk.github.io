# Bahasa (Indonesia / English) dan efek tampilan

## Pemilih bahasa
- Tombol **ID | EN** ada di bilah atas (juga di layar masuk). Pilihan disimpan di pengaturan perangkat (`ergo.settings.v1.lang`), dan berlaku juga untuk APK karena APK memuat situs yang sama. Kontrol "Bahasa" di Profil memakai mekanisme yang sama.
- Berganti bahasa **tanpa memuat ulang**: DOM yang ada diterjemahkan ulang (`retranslateDom`), sehingga layar kamera/analisis yang sedang berjalan tidak terganggu. Halaman hasil/sesi/profil digambar ulang agar teks pada kanvas ikut berganti.

## Cara kerja (agar mudah dirawat)
- Teks sumber di kode tetap Bahasa Indonesia. `tr()` (js/i18n/index.js) menerjemahkan di titik tampil: `h()`, `textContent`, atribut `title/aria-label/placeholder/alt`, toast, judul halaman, kanvas (skeleton.js, hero3d.js), dan SVG ilustrasi.
- Kamus: `en.js` (kunci `t()`), `en-phrases.js` (±720 kalimat/pola, `{}` = bagian dinamis yang diterjemahkan rekursif), `en-extra.js` (tambahan manual dan kosakata bagian tubuh).
- **Teks yang tidak ada di kamus tampil apa adanya (Indonesia)**; tidak ada teks yang hilang. Menambah teks baru di kode: tambahkan pasangannya ke `en-extra.js` (atau `en-phrases.js`).
- Hasil yang tersimpan menyimpan kalimat dalam bahasa saat analisis; saat dibuka, kalimat itu diterjemahkan lewat kamus yang sama. Kalimat dinamis yang polanya tidak dikenal bisa tetap berbahasa Indonesia.

## Batasan yang jujur
- Terjemahan Inggris ditulis mesin dan **belum ditinjau penutur asli** maupun ahli ergonomi. Istilah teknis perlu ditinjau sebelum dipakai resmi.
- Uji otomatis memeriksa kelengkapan kunci dan jumlah placeholder, bukan ketepatan makna.

## Tampilan dan gerak
- `css/app.css`: semua warna adalah variabel di bagian atas. Terang = putih dan biru; gelap = biru tua. Warna lain hanya untuk status. Huruf: Figtree (`web/fonts`, SIL OFL).
- `js/ui/art.js`: ilustrasi SVG asli. `Preview()` menampilkan contoh pembacaan sudut; angkanya dihitung dari gambar, bukan dari pengguna.
- `js/ui/fx.js`: di beranda setiap `.panel` menempel (sticky) lalu tertutup panel berikutnya; di semua halaman isi muncul saat masuk layar dan menghilang saat keluar, ke dua arah. Mati bila perangkat memakai "kurangi gerak", dan tidak dipakai pada layar kamera.
- Model 3D (`hero3d.js`: `el` = model dan pilihan, `panel` = pengatur sudut) berada di bagian awal beranda; animasi tokoh 2D tetap dipakai di layar masuk.
- Beranda berpindah satu bagian per gerakan (`paging()` di fx.js): roda/trackpad, PageDown/panah/spasi, usapan jari, dan titik penunjuk di kanan. Panel yang jauh lebih tinggi dari layar mendapat perhentian tambahan (`stopsFor`).
- Mode dan bahasa: tombol melayang, Profil, atau **Alt+D**.
