// Gabungan beberapa pembacaan orang yang sama pada ukuran berbeda. Titik yang disepakati dirata-ratakan; titik yang berpindah-pindah
// diturunkan keyakinannya, karena keyakinan model saja sering tinggi pada titik yang salah (lihat docs/VALIDASI.md).
// Batas sebaran terhadap akar luas kotak badan, per sendi: mengikuti ragam anotasi manusia pada COCO (sigma), karena letak bahu dan
// pinggul memang kurang tegas dibanding pergelangan tangan.
const SIGMA = [0.026, 0.025, 0.025, 0.035, 0.035, 0.079, 0.079, 0.072, 0.072, 0.062, 0.062, 0.107, 0.107, 0.087, 0.087, 0.089, 0.089];
const DOUBT = SIGMA.map((s) => Math.max(0.035, Math.min(0.06, s * 0.6))), SURE = DOUBT.map((d) => d * 0.4);
const LIMBS = [[7, 8], [9, 10], [13, 14], [15, 16]];   // siku, pergelangan tangan, lutut, pergelangan kaki (kiri, kanan)
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Samakan label kiri/kanan anggota gerak dengan acuan (model dapat menukarnya pada tampak samping). */
export function alignSides(ref, k) {
  const out = k.slice();
  for (const [l, r] of LIMBS) if (d2(k[l], ref[r]) + d2(k[r], ref[l]) < 0.6 * (d2(k[l], ref[l]) + d2(k[r], ref[r]))) { out[l] = k[r]; out[r] = k[l]; }
  return out;
}
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** ref: orang acuan { box, kpts:[x,y,c]*17 }; others: pembacaan lain atas orang yang sama. Titik hasil: [x, y, keyakinan, sebaran, keyakinan model]. */
export function consensus(ref, others) {
  const b = ref.box, size = Math.max(1, Math.sqrt((b[2] - b[0]) * (b[3] - b[1]))), all = [ref.kpts, ...others.map((o) => alignSides(ref.kpts, o.kpts))];
  const kpts = ref.kpts.map((_, j) => {
    const p = all.map((k) => k[j]), mx = median(p.map((q) => q[0])), my = median(p.map((q) => q[1])), dist = p.map((q) => Math.hypot(q[0] - mx, q[1] - my) / size);
    let x = 0, y = 0, w = 0; p.forEach((q, i) => { if (dist[i] <= DOUBT[j] || p.length < 3) { const c = q[2] * q[2] + 1e-6; x += q[0] * c; y += q[1] * c; w += c; } });
    if (!w) { x = mx; y = my; w = 1; }
    const raw = p.reduce((s, q) => s + q[2], 0) / p.length, spread = Math.max(...dist);
    // hanya satu pembacaan: kesepakatan tidak diketahui, jadi paling tinggi "perkiraan"
    const cap = p.length < 2 ? 0.55 : spread <= SURE[j] ? 1 : spread >= DOUBT[j] ? 0.3 : 0.9 - 0.45 * ((spread - SURE[j]) / (DOUBT[j] - SURE[j]));
    return [x / w, y / w, Math.min(raw, cap), spread, raw];
  });
  return { score: ref.score, box: ref.box, kpts, readings: all.length };
}
