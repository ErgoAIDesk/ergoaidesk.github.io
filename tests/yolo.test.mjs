import test from "node:test";
import assert from "node:assert/strict";
import { decode } from "../web/js/pose/yolo-core.js";
import { toLandmarks, pickPerson, samePerson, roiOf, COCO_TO_LM } from "../web/js/pose/yolo-provider.js";
import { LM } from "../web/js/pose/landmarks.js";
import { buildCoverage } from "../web/js/analysis/coverage.js";

function tensor(rows) { const A = rows.length, d = new Float32Array(56 * A); rows.forEach((r, i) => r.forEach((v, c) => { d[c * A + i] = v; })); return [d, A]; }
const row = (cx, cy, w, h, s, k = [cx, cy, 0.9]) => [cx, cy, w, h, s, ...Array.from({ length: 17 }, () => k).flat()];

test("decode: kotak bertumpuk disaring, skor rendah dibuang", () => {
  const p = decode(...tensor([row(100, 100, 80, 160, 0.9), row(102, 101, 80, 160, 0.7), row(400, 100, 50, 90, 0.6), row(300, 300, 20, 20, 0.1)]), 0.35);
  assert.deepEqual(p.map((x) => +x.score.toFixed(1)), [0.9, 0.6]);
});
test("orang utama dipilih, bukan orang kecil di latar", () => {
  assert.equal(pickPerson([{ score: 0.9, box: [0, 0, 50, 90] }, { score: 0.8, box: [0, 0, 300, 300] }]).score, 0.8);
  assert.equal(pickPerson([]), null);
});
test("urutan COCO dipetakan ke sendi yang benar", () => {
  assert.equal(COCO_TO_LM.length, 17);
  assert.deepEqual([0, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((i) => COCO_TO_LM[i]),
    [LM.nose, LM.ear.left, LM.ear.right, LM.shoulder.left, LM.shoulder.right, LM.elbow.left, LM.elbow.right, LM.wrist.left, LM.wrist.right, LM.hip.left, LM.hip.right, LM.knee.left, LM.knee.right, LM.ankle.left, LM.ankle.right]);
});
test("koordinat dikembalikan ke gambar asli setelah skala dan bantalan", () => {
  const L = toLandmarks(Array(17).fill([32 + 160, 16 + 120, 0.8]), { scale: 0.5, padX: 32, padY: 16, width: 640, height: 480 });
  assert.ok(Math.abs(L[0].x - 0.5) < 1e-9 && Math.abs(L[0].y - 0.5) < 1e-9);
  assert.ok(L[LM.toe.left].unsupported && L[LM.toe.left].visibility === 0);
});
test("telapak kaki dijelaskan sebagai batas model, bukan tertutup", () => {
  const L = toLandmarks(Array(17).fill([100, 100, 0.9]), { scale: 1, padX: 0, padY: 0, width: 200, height: 200 });
  const c = buildCoverage({ landmarks: L, width: 200, height: 200 }, { view: "lateral", side: "left" }).cells.find((x) => x.part === "foot" && x.side === "left");
  assert.equal(c.state, "none"); assert.match(c.reason, /17 titik/);
});

test("pelacakan: tetap pada orang yang sama walau orang lain lebih besar, dan ikut saat bergerak cepat", () => {
  const a = { score: 0.6, box: [130, 100, 230, 300] }, big = { score: 0.95, box: [400, 0, 900, 600] };
  assert.equal(samePerson([big, a], [100, 100, 200, 300]), a);
  assert.equal(samePerson([{ score: 0.8, box: [210, 100, 310, 300] }], [100, 100, 200, 300]).box[0], 210);   // melompat selebar badan
  assert.equal(samePerson([big], [100, 100, 200, 300]), null);
});
test("area pelacakan memuat orangnya, ikut arah gerak, dan tidak keluar gambar", () => {
  const r = roiOf([100, 100, 200, 300], [40, 0], 640, 480);
  assert.ok(r.x < 100 && r.y < 100 && r.x + r.w > 240 && r.y + r.h > 300);
  const e = roiOf([600, 400, 660, 500], [50, 50], 640, 480); assert.ok(e.x + e.w <= 640 && e.y + e.h <= 480);
});
