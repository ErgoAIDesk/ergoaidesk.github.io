// Menjalankan YOLO26 Pose di luar utas utama agar antarmuka tetap lancar.
import { load, infer, probe } from "./yolo-core.js";
let q = Promise.resolve();
onmessage = ({ data: m }) => { q = q.then(async () => {
  try { postMessage({ id: m.id, ok: true, value: m.type === "load" ? await load(m.model, m.kind) : m.type === "probe" ? await probe() : await infer(m.rgba, m.w, m.h, m.minScore) }); }
  catch (e) { postMessage({ id: m.id, ok: false, error: String(e?.message || e) }); }
}); };
postMessage({ ready: true });
