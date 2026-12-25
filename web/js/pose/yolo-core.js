// Inti YOLO26 Pose di atas ONNX Runtime Web. Dipakai di dalam worker (yolo-worker.js) atau langsung bila worker tidak tersedia.
const BASE = new URL("../../vendor/yolo26-pose/", import.meta.url).href;
export const MODELS = { n: "yolo26n-pose.onnx", s: "yolo26s-pose.onnx" };
let ort = null, backend = null;
const sessions = {}, bytes = {};
/** Unduh model tanpa menahan antrean pembacaan. */
export const prefetch = (m) => (bytes[m] ||= (async () => { const r = await fetch(BASE + MODELS[m]); if (!r.ok) throw new Error(`Model pose tidak dapat dimuat (${r.status}).`); return new Uint8Array(await r.arrayBuffer()); })().catch((e) => { delete bytes[m]; throw e; }));

async function open(kind, want) {
  ort ||= await import(BASE + (kind === "webgpu" ? "ort.webgpu.min.mjs" : "ort.wasm.min.mjs"));
  ort.env.wasm.wasmPaths = BASE; ort.env.logLevel = "error";
  ort.env.wasm.numThreads = globalThis.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  const b = await prefetch(want); sessions[want] = await ort.InferenceSession.create(b, { executionProviders: [kind], graphOptimizationLevel: "all" });
  backend = kind; delete bytes[want];
}
/** Muat model pada mesin tertentu: "wasm" (CPU) atau "webgpu". */
export async function load(want, kind = "wasm") {
  if (sessions[want]) return { backend };
  if (kind === "webgpu") { const a = await navigator.gpu?.requestAdapter(); if (!a || a.isFallbackAdapter || a.info?.isFallbackAdapter) throw new Error("GPU tidak tersedia."); }
  await open(kind, want);
  return { backend };
}
/** Skor pada masukan uji yang tetap, untuk memastikan GPU menghasilkan angka yang sama dengan CPU, beserta waktunya. */
export async function probe(want) {
  const n = 320, d = new Float32Array(3 * n * n); for (let i = 0; i < d.length; i++) d[i] = (0.5 + 0.5 * Math.sin((i % n) / 23) * Math.cos(Math.floor(i / n) / 17));
  await exec(want, d, n, n); const t = performance.now(), o = await exec(want, d, n, n), A = o.dims[2];
  return { ms: performance.now() - t, row: Array.from(o.data.slice(0, A)) };
}
async function exec(want, data, w, h) {
  const session = sessions[want];
  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", data, [1, 3, h, w]) });
  const o = out[session.outputNames[0]]; return { data: o.data, dims: o.dims };
}

/** rgba: piksel gambar berukuran w×h (kelipatan 32). Hasil: daftar orang { score, box, kpts:[x,y,c]*17 } dalam piksel masukan. */
export async function infer(want, rgba, w, h, minScore) {
  const N = w * h, x = new Float32Array(3 * N);
  for (let i = 0, j = 0; i < N; i++, j += 4) { x[i] = rgba[j] / 255; x[N + i] = rgba[j + 1] / 255; x[2 * N + i] = rgba[j + 2] / 255; }
  const { data, dims } = await exec(want, x, w, h);
  return decode(data, dims[2], minScore);
}

/** Keluaran [1,56,A]: cx, cy, w, h, skor, lalu 17×(x, y, keyakinan). Kotak bertumpuk disaring dengan NMS (IoU 0,5). */
export function decode(d, A, minScore = 0.35) {
  const c = [];
  for (let i = 0; i < A; i++) if (d[4 * A + i] >= minScore) c.push(i);
  c.sort((a, b) => d[4 * A + b] - d[4 * A + a]);
  const keep = [];
  for (const i of c) {
    const bw = d[2 * A + i], bh = d[3 * A + i], b = [d[i] - bw / 2, d[A + i] - bh / 2, d[i] + bw / 2, d[A + i] + bh / 2];
    if (keep.some((k) => iou(k.box, b) > 0.5)) continue;
    const kpts = []; for (let k = 0; k < 17; k++) kpts.push([d[(5 + 3 * k) * A + i], d[(6 + 3 * k) * A + i], d[(7 + 3 * k) * A + i]]);
    keep.push({ score: d[4 * A + i], box: b, kpts }); if (keep.length >= 10) break;
  }
  return keep;
}
function iou(a, b) {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (w <= 0 || h <= 0) return 0;
  const i = w * h; return i / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - i);
}
