// Menjalankan model pose di luar utas utama agar antarmuka tetap lancar. Satu worker untuk YOLO, satu lagi untuk titik kaki.
import { load, infer, probe } from "./yolo-core.js";
import { loadFoot, inferFoot } from "./foot-core.js";
const RUN = { load: (m) => load(m.model, m.kind), probe: () => probe(), infer: (m) => infer(m.rgba, m.w, m.h, m.minScore), footload: () => loadFoot(), foot: (m) => inferFoot(m.rgba) };
let q = Promise.resolve();
onmessage = ({ data: m }) => { q = q.then(async () => {
  try { postMessage({ id: m.id, ok: true, value: await RUN[m.type](m) }); }
  catch (e) { postMessage({ id: m.id, ok: false, error: String(e?.message || e) }); }
}); };
postMessage({ ready: true });
