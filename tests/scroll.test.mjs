import test from "node:test";
import assert from "node:assert/strict";
import { stopsFor, nextStop } from "../web/js/ui/fx.js";

test("panel setinggi layar: satu perhentian per panel", () => {
  const { stops, first } = stopsFor([736, 736, 736], { home: 96, header: 64, room: 800, max: 9999 });
  assert.deepEqual(first, [0, 1, 2]);
  assert.deepEqual(stops, [0, 96 + 736 - 64, 96 + 1472 - 64]);
});
test("panel lebih tinggi dari layar mendapat perhentian tambahan sampai bagian bawahnya terlihat", () => {
  const { stops, first } = stopsFor([600, 1400, 600], { home: 64, header: 64, room: 664, max: 9999 });
  assert.equal(stops[first[1]], 600);
  const last = stops[first[2] - 1];
  assert.equal(last, 64 + 600 + 1400 - 664);                               // tepi bawah panel tepat di tepi bawah layar
  for (let i = 1; i < stops.length; i++) assert.ok(stops[i] > stops[i - 1]);
});
test("satu gerakan pindah ke perhentian berikutnya, juga dari posisi di tengah, dan berhenti di ujung", () => {
  const s = [0, 700, 1400];
  assert.equal(nextStop(s, 0, 1), 1); assert.equal(nextStop(s, 300, 1), 1); assert.equal(nextStop(s, 300, -1), 0);
  assert.equal(nextStop(s, 1400, 1), null); assert.equal(nextStop(s, 0, -1), null);
});
