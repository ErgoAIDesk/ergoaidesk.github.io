// Titik kaki yang tidak dimiliki YOLO (17 titik COCO): tumit dan ujung kaki dibaca oleh BlazePose Full pada orang yang sudah
// dikunci YOLO, lalu ditempelkan ke pergelangan kaki YOLO. Tengah kaki = titik tengah tumit–ujung kaki (dihitung, bukan dideteksi).
// Berkas ini murni hitungan (tanpa DOM) agar dapat diuji di Node.
const HIP = [11, 12], ANKLE = [15, 16];      // indeks COCO kiri, kanan
const SHIFT_MAX = 0.18, LEN = [0.03, 0.42];  // terhadap jari-jari badan (pinggul ke titik terjauh)

/** Kotak persegi untuk BlazePose: berpusat di pinggul dan memuat seluruh badan. kpts/box dalam piksel gambar. */
export function footRoi(kpts, box) {
  const seen = kpts.filter((p) => p[2] > 0.3), hips = HIP.map((i) => kpts[i]).filter((p) => p[2] > 0.3);
  if (!hips.length || seen.length < 4) { const s = Math.max(box[2] - box[0], box[3] - box[1]); return { cx: (box[0] + box[2]) / 2, cy: (box[1] + box[3]) / 2, size: s * 1.25, r: s / 2 }; }
  const cx = hips.reduce((a, p) => a + p[0], 0) / hips.length, cy = hips.reduce((a, p) => a + p[1], 0) / hips.length;
  const r = Math.max(8, ...seen.map((p) => Math.hypot(p[0] - cx, p[1] - cy))) * 1.12;
  return { cx, cy, size: r * 2.5, r };
}
/** Perlu membaca kaki? Hanya bila pergelangan kaki terlihat di dalam gambar. */
export const wantsFoot = (kpts, w, h) => ANKLE.some((i) => { const p = kpts[i]; return p[2] >= 0.35 && p[0] >= 0 && p[1] >= 0 && p[0] <= w && p[1] <= h; });

/**
 * Cocokkan kaki BlazePose dengan pergelangan kaki YOLO (label kiri/kanan kedua model bisa berbeda) dan simpan sebagai geseran
 * dari pergelangan. feet: { score, side:[{ankle,heel,toe}, …] } dengan titik [x,y,keyakinan] dalam piksel gambar.
 * Hasil per sisi COCO: { heel:[dx,dy,c], toe:[dx,dy,c] } dalam satuan r, atau null bila tidak cocok.
 */
export function matchFeet(kpts, feet, r) {
  if (!feet || feet.score < 0.5) return [null, null];
  const d = (s, j) => Math.hypot(feet.side[j].ankle[0] - kpts[ANKLE[s]][0], feet.side[j].ankle[1] - kpts[ANKLE[s]][1]) / r;
  const w = ANKLE.map((i) => (kpts[i][2] >= 0.35 ? 1 : 0));
  const swap = w[0] * d(0, 1) + w[1] * d(1, 0) < w[0] * d(0, 0) + w[1] * d(1, 1);
  return [0, 1].map((s) => {
    const j = swap ? 1 - s : s, f = feet.side[j]; if (!w[s] || d(s, j) > SHIFT_MAX) return null;
    const off = (p) => [(p[0] - f.ankle[0]) / r, (p[1] - f.ankle[1]) / r, p[2]], toe = off(f.toe), heel = off(f.heel), len = Math.hypot(toe[0], toe[1]);
    return len < LEN[0] || len > LEN[1] ? null : { heel, toe };
  });
}
/** Titik kaki pada bingkai ini: pergelangan YOLO + geseran. null = tidak terlihat/tidak cocok. */
export function placeFeet(kpts, off, r) {
  return [0, 1].map((s) => {
    const a = kpts[ANKLE[s]], o = off?.[s]; if (!o || a[2] < 0.35) return null;
    const at = (p, c = p[2]) => [a[0] + p[0] * r, a[1] + p[1] * r, Math.min(a[2], c)], h = o.heel, t = o.toe;
    return { heel: at(h), toe: at(t), mid: at([(h[0] + t[0]) / 2, (h[1] + t[1]) / 2], Math.min(h[2], t[2])) };
  });
}
