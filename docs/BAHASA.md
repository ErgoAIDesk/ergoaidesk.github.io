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

## Tampilan "meja kerja di pagi hari"
- `css/app.css` ditulis ulang sebagai satu berkas tanpa lapisan timpa-menimpa. Semua warna adalah variabel di bagian atas: terang = putih dan biru langit lembut, gelap = biru senja dengan lampu menyala. Persik hanya untuk ajakan utama, hijau/jingga/merah hanya untuk status.
- Huruf (di `web/fonts`, lisensi SIL OFL): Fredoka untuk judul, Nunito untuk isi.
- Gambar di `js/ui/art.js` adalah SVG asli. `Room()` = ruangan pembuka (jendela, lampu, kucing, tokoh yang duduknya diluruskan dengan penggeser). Hanya hiasan, bukan hasil ukur.
- Mode terang/gelap dan bahasa: tombol melayang, Profil, atau **Alt+D**. Gerak berhenti bila perangkat memakai "kurangi gerak".
