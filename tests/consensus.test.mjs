import test from "node:test";
import assert from "node:assert/strict";
import { consensus, alignSides } from "../web/js/pose/consensus.js";
import { toLandmarks } from "../web/js/pose/yolo-provider.js";
import { buildCoverage } from "../web/js/analysis/coverage.js";
import { assessQuality } from "../web/js/analysis/quality.js";
import { LM } from "../web/js/pose/landmarks.js";
const person = (mv = {}) => ({ score: 0.9, box: [0, 0, 100, 100], kpts: Array.from({ length: 17 }, (_, i) => [10 + 5 * i + (mv[i]?.[0] ?? 0), 20 + 4 * i + (mv[i]?.[1] ?? 0), 0.95]) });

test("pembacaan yang sepakat: keyakinan tetap, letak dirata-ratakan", () => {
  const p = consensus(person(), [person({ 5: [1, 0] }), person({ 5: [-1, 0] })]);
  assert.ok(Math.abs(p.kpts[5][0] - 35) < 1e-6); assert.ok(Math.abs(p.kpts[5][2] - 0.95) < 1e-6);
});
test("satu titik berpindah jauh: keyakinan turun di bawah batas nilai, titik lain tidak terpengaruh", () => {
  const p = consensus(person(), [person({ 11: [30, 0] }), person()]);
  assert.ok(p.kpts[11][2] < 0.4); assert.ok(Math.abs(p.kpts[11][0] - 65) < 1e-6); assert.ok(p.kpts[12][2] > 0.9);
});
test("hanya satu pembacaan: paling tinggi perkiraan", () => assert.ok(consensus(person(), []).kpts.every((q) => q[2] <= 0.55)));
test("label kiri/kanan yang tertukar pada anggota gerak disamakan", () => {
  const a = person().kpts, b = a.slice(); b[13] = a[14]; b[14] = a[13]; b[15] = a[16]; b[16] = a[15];
  assert.deepEqual(alignSides(a, b), a);
});
test("titik yang letaknya belum pasti dijelaskan dan tidak menghalangi analisis", () => {
  const p = consensus(person(), [person({ 11: [30, 0], 12: [30, 0] }), person()]), L = toLandmarks(p.kpts, { scale: 1, padX: 0, padY: 0, width: 100, height: 100 });
  assert.ok(L[LM.hip.left].unsure && L[LM.hip.left].raw > 0.9);
  const f = { landmarks: L, width: 100, height: 100 }, meta = { view: "lateral", side: "left" };
  assert.match(buildCoverage(f, meta).cells.find((c) => c.part === "hip" && c.side === "left").reason, /belum pasti/);
  const q = assessQuality(f, meta, { brightness: 120, isStatic: true }); assert.ok(q.canCapture); assert.match(q.items.find((i) => i.id === "body").text, /pinggul/);
});
