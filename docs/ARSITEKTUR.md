# Arsitektur

```
Peramban / WebView (Capacitor)                          Server (opsional)
┌───────────────────────────────────────────┐           ┌──────────────────────────┐
│ UI (vanilla ES modules, tanpa build)      │           │ FastAPI  /api/v1         │
│  ├ analysis-view  kamera / unggah         │  hasil    │  auth (scrypt + JWT)     │
│  ├ PoseProvider ──► YOLO26 Pose (ONNX)    │  angka    │  sessions (CRUD, PDF)    │
│  │      (wasm + tflite lokal, WebGL)      │ ───────►  │ SQLAlchemy → PostgreSQL  │
│  ├ analysis/  geometri, ergonomi, kualitas│  (tanpa   │ (SQLite untuk dev/tes)   │
│  ├ skeleton.js  render kerangka dinamis   │   foto)   │ serve ../web (opsional)  │
│  └ store.js  localStorage (hasil, bukan foto)│        └──────────────────────────┘
└───────────────────────────────────────────┘
```

## Tampak dan peta keterlihatan
`measure(frame, view)` bercabang ke `measureLateral` atau `measureSuperior` (`analysis/ergonomics.js`); urutan aspek per tampak ada di `THRESHOLDS.orders`, aspek langsung di `THRESHOLDS.liveIds`, dan kecocokan sudut kamera di `viewStateOf()` (lateral: rasio jarak bahu; superior: rasio panjang badan/lebar bahu).
`analysis/coverage.js` (`buildCoverage`) menghasilkan peta keterlihatan per bagian tubuh kiri/kanan beserta alasan dan aspek terdampak; `ui/coverage-view.js` menampilkannya, dan hasilnya disimpan pada `result.coverage` serta dikirim ke API (`view`, `coverage`).
**Beranda 3D.** `ui/hero3d.js`: `buildBody` (kinematika dari lima sudut), `makeCamera` (proyeksi perspektif; yaw/pitch), `Hero3D` (kanvas, seret/keyboard, tampak, preset, slider). Status memakai `THRESHOLDS.metrics[id].ok`. Berhenti menggambar saat tidak terlihat/tab tersembunyi; gerak berkurang dihormati (`prefers-reduced-motion`). Diuji geometrinya di `tests/analysis.test.mjs`.
**Pembaruan otomatis.** `sw.js` memvalidasi ulang berkas aplikasi (`cache: "no-cache"`), model/wasm cache-first. Workflow Pages mengganti `VERSION` dengan hash commit; `main.js` memeriksa pembaruan saat aplikasi kembali ke depan dan memuat ulang sekali bila SW baru mengambil alih, kecuali saat `#/analisis`, `#/hasil`, `#/sesi` terbuka (menunggu perpindahan halaman).
**Sesi & banyak foto.** `analysis/session.js`: `classifyView` (heuristik tampak), `analyzeFrame` (kalibrasi → ukur → kualitas → agregat → hasil), `buildSession` (mengelompokkan per tampak + asimetri antar-foto). Sesi disimpan sebagai satu rekaman `kind:"session"` di localStorage (hasil per foto tertanam, tanpa gambar), dibuka di `#/sesi/<id>` oleh `ui/session-view.js`. **Kalibrasi** (`analysis/calibration.js`): `rollFromLine`/`rotateFrame` untuk penanda, `attitudeFromEuler`/`assessAttitude` untuk sensor. Data `calibration` hanya lokal; payload API tidak berubah. Ambang di `CAL` dan `THRESHOLDS.lateralAsymmetry`.
Menambah tampak baru: tambahkan metrik + urutan di `thresholds.js`, cabang pengukuran, aturan `viewStateOf`, `APPLIES`/`SUPERIOR_SKIP` setara di `coverage.js`, dan gambar di `skeleton.js`.

## Modul pose yang dapat diganti
`web/js/pose/yolo-provider.js` mendefinisikan antarmuka:
`name, version, isSimulated, init(), detect(source,{isStatic}) → {landmarks[35], width, height} | null, setComplexity(), reset(), dispose()`.
YOLO26 Pose menghasilkan 17 titik COCO (termasuk pergelangan kaki). Tumit dan ujung kaki dibaca BlazePose Full (`foot-core.js`, worker terpisah, dimuat saat pergelangan kaki pertama kali terlihat) pada orang yang dikunci YOLO, dicocokkan dan ditempel ke pergelangan YOLO (`foot.js`); tengah kaki = titik tengah tumit–ujung kaki. Pada kamera, kaki dibaca di latar tanpa menahan kerangka. `unsupported` = model kaki tidak tersedia; keyakinan 0 = tidak terlihat/tidak cocok. Titik memakai indeks internal 35 titik dan koordinat ternormalisasi (`landmarks.js`). Untuk mengganti model (mis. MediaPipe Tasks `PoseLandmarker`,
MoveNet, atau model server): buat kelas provider baru yang memetakan keluarannya ke format itu, lalu ganti satu baris di `analysis-view.js`
(`getProvider`). UI, penilaian, dan backend tidak berubah. `demo-provider.js` adalah contoh provider paling kecil.
Model yang dibundel: YOLO26n/s Pose (AGPL-3.0) dan BlazePose Full untuk kaki (Apache-2.0); lihat `web/vendor/*/README.txt`.

**Foto** dibaca tiga kali (`_photo`: seluruh gambar 640, lalu area orangnya 512 dan 384) dengan YOLO26s lalu digabung `consensus()`; titik yang tidak sepakat diberi `unsure` dan keyakinan diturunkan (`raw` = keyakinan model). **Kamera** memakai tangga `STEPS`: mulai dari nano, naik ke small bila perangkat cukup cepat, turun bila lambat. Setelah "Ambil hasil", tiga gambar dari masa rekam dibaca ulang seperti foto lalu dilepas dari memori. `sw.js` menambahkan header COOP/COEP agar ONNX Runtime dapat memakai beberapa utas (berlaku mulai kunjungan kedua).

## Alur data satu frame
`detect` → One-Euro smoothing (`one-euro.js`) → `measure` (sudut mentah + keyakinan per metrik, pilih sisi terlihat, arah hadap, rasio sudut samping) →
`assessQuality` (gerbang) → `evaluate` (status, basis, alasan, rekomendasi) → `drawPose`. Perekaman 3 detik mengumpulkan `measure` lalu `aggregate` (median, cakupan, sebaran).
Status: `sesuai | perlu_diperhatikan | belum_dapat_dinilai`; basis: `terdeteksi | perkiraan | dilaporkan | tidak_dapat_dinilai`.
Nilai tidak terdeteksi tidak pernah diisi (`value: null`).

## Konfigurasi ambang
`web/js/analysis/thresholds.js` (satu berkas, berversi): rentang per metrik, ambang keyakinan, sudut samping, kualitas. Tiap metrik membawa `basis` dan `verified`
(angka tertulis pada sumber atau bukan). Rekomendasi di `recommendations.js`. Edukasi di `content/education.js`.

## Keamanan
- Kata sandi: scrypt (N=2^14, r=8, p=1) + salt; verifikasi waktu-konstan; hash tiruan agar waktu respons tidak membocorkan akun.
- JWT HS256 dengan `exp` wajib; `SECRET_KEY` wajib (≥32 karakter) pada `ENV=production`, tidak ada rahasia di frontend.
- Kontrol akses: semua query sesi difilter `user_id`; pengguna lain mendapat 404.
- Validasi Pydantic ketat (enum status, batas panjang/jumlah, rentang angka); batas ukuran badan 128 KB; maks 1000 sesi/pengguna; idempoten via `client_id`.
- Pembatas percobaan login dalam memori (untuk multi-instance gunakan Redis/WAF).
- Header: CSP ketat (`script-src 'self' 'wasm-unsafe-eval'`, tanpa `unsafe-eval`), `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(self)`, `Cache-Control: no-store` pada API.
- Semua teks dinamis di UI dibuat lewat DOM (`textContent`), bukan `innerHTML`; teks PDF di-escape.
- Token disimpan di localStorage (risiko bila ada XSS; CSP dan DOM-aman mengurangi). Alternatif: cookie HttpOnly + CSRF bila diperlukan.
- Risiko yang diketahui: rate limit tidak terdistribusi; tidak ada verifikasi email, reset kata sandi, atau MFA; tidak ada audit log. Tambahkan sebelum produksi.

## YOLO26 Pose dan pelacakan real-time
- `yolo-worker.js` menjalankan model di worker (WebAssembly). GPU (WebGPU) dicoba di latar dan hanya dipakai bila angkanya sama dengan CPU dan lebih cepat; bila gagal, tetap CPU.
- Kamera: `YoloPoseProvider._follow()` mengunci satu orang (terbesar pada awalnya), memotong area di sekitarnya, dan mengikutinya. Gambar penuh diperiksa ulang tiap 15 bingkai atau saat orangnya hilang; setelah 1,5 detik hilang, orang dipilih ulang.
- Ukuran masukan turun otomatis 640 → 512 → 416 → 320 bila perangkat lambat. Bila deteksi > 70 ms, layar menampilkan bingkai yang dianalisis agar kerangka tidak tertinggal.
- Ganti berkas model: perbarui `MODEL_CACHE` di `sw.js`.
