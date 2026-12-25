// Inti BlazePose Full di atas ONNX Runtime Web (CPU). Masukan 256×256, keluaran 39 titik × (x, y, z, terlihat, hadir).
const ORT = new URL("../../vendor/yolo26-pose/", import.meta.url).href, MODEL = new URL("../../vendor/blazepose-foot/blazepose-full.onnx", import.meta.url).href;
let ort = null, session = null;
export const SIZE = 256;
export async function loadFoot() {
  if (session) return true;
  ort = await import(ORT + "ort.wasm.min.mjs"); ort.env.wasm.wasmPaths = ORT; ort.env.logLevel = "error"; ort.env.wasm.numThreads = globalThis.crossOriginIsolated ? 2 : 1;
  const res = await fetch(MODEL); if (!res.ok) throw new Error(`Model kaki tidak dapat dimuat (${res.status}).`);
  session = await ort.InferenceSession.create(new Uint8Array(await res.arrayBuffer()), { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
  return true;
}
const sig = (v) => 1 / (1 + Math.exp(-v));
/** Hasil dalam piksel masukan 256×256: { score, side: [kiri, kanan] } dengan { ankle, heel, toe } = [x, y, keyakinan]. */
export async function inferFoot(rgba) {
  const n = SIZE * SIZE, x = new Float32Array(3 * n);
  for (let i = 0, j = 0, k = 0; i < n; i++, j += 4) { x[k++] = rgba[j] / 255; x[k++] = rgba[j + 1] / 255; x[k++] = rgba[j + 2] / 255; }
  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", x, [1, SIZE, SIZE, 3]) }), d = out.Identity.data;
  const p = (i) => [d[i * 5], d[i * 5 + 1], Math.min(sig(d[i * 5 + 3]), sig(d[i * 5 + 4]))];
  return { score: out.Identity_1.data[0], side: [0, 1].map((s) => ({ ankle: p(27 + s), heel: p(29 + s), toe: p(31 + s) })) };
}
