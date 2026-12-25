// Provider pose: Ultralytics YOLO26 Pose (17 titik COCO), berjalan di perangkat lewat ONNX Runtime Web (WebGPU atau WebAssembly).
// Antarmuka PoseProvider (model lain dapat dipasang tanpa menyentuh UI/analisis):
//   name, version, isSimulated, init(), detect(source, {isStatic, view}) -> {landmarks[35], width, height} | null, setModel(), reset(), dispose()
// Titik COCO dipetakan ke indeks 35 titik internal (landmarks.js). Tumit dan ujung kaki tidak dimiliki YOLO: dibaca BlazePose pada orang
// yang sama (foot.js). Titik yang modelnya tidak tersedia ditandai `unsupported`; yang tidak terlihat diberi keyakinan 0, tidak ditebak.
import { footRoi, wantsFoot, matchFeet, placeFeet } from "./foot.js";
export const COCO_TO_LM = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const NAMES = { n: "YOLO26n-pose", s: "YOLO26s-pose" };
const PHOTO = 640, LIVE = [640, 512, 416, 320], MIN_SCORE = 0.35;

/** Orang yang dianalisis: paling besar dan paling yakin (pekerja utama, bukan orang di latar). */
export function pickPerson(list) {
  let best = null, bs = 0;
  for (const p of list) { const s = p.score * Math.sqrt(Math.max(0, (p.box[2] - p.box[0]) * (p.box[3] - p.box[1]))); if (s > bs) { bs = s; best = p; } }
  return best;
}
const iou = (a, b) => {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (w <= 0 || h <= 0) return 0;
  return (w * h) / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - w * h);
};
/** Orang yang sama dengan bingkai sebelumnya: tumpang tindih terbesar, atau terdekat dengan ukuran serupa bila bergerak cepat. */
export function samePerson(list, box) {
  let best = null, bs = 0; const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2, size = Math.hypot(box[2] - box[0], box[3] - box[1]) || 1;
  for (const p of list) {
    const d = Math.hypot((p.box[0] + p.box[2]) / 2 - cx, (p.box[1] + p.box[3]) / 2 - cy) / size, r = Math.hypot(p.box[2] - p.box[0], p.box[3] - p.box[1]) / size;
    const s = iou(p.box, box) + (d < 0.8 && r > 0.5 && r < 2 ? 0.3 * (1 - d) : 0); if (s > bs) { bs = s; best = p; }
  }
  return bs > 0.08 ? best : null;
}
/** Area di sekitar orang yang dilacak (diperlebar, ikut arah gerak), dibatasi tepi gambar. */
export function roiOf(box, vel, width, height) {
  const w = box[2] - box[0], h = box[3] - box[1], m = 0.22 * Math.max(w, h) + 16, cl = (v, hi) => Math.max(0, Math.min(hi, v));
  const x0 = cl(box[0] - m + Math.min(0, vel[0]), width), y0 = cl(box[1] - m + Math.min(0, vel[1]), height), x1 = cl(box[2] + m + Math.max(0, vel[0]), width), y1 = cl(box[3] + m + Math.max(0, vel[1]), height);
  return { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
}
/** Titik COCO (piksel masukan, sudah diberi bantalan) -> 35 titik ternormalisasi pada gambar asli. */
export function toLandmarks(kpts, { scale, padX, padY, width, height, feet }) {
  const L = Array.from({ length: 35 }, () => ({ x: 0, y: 0, z: 0, visibility: 0, unsupported: true }));
  kpts.forEach(([x, y, c], i) => { L[COCO_TO_LM[i]] = { x: (x - padX) / scale / width, y: (y - padY) / scale / height, z: 0, visibility: Math.max(0, Math.min(1, c)) }; });
  if (feet) feet.forEach((f, s) => [[29, "heel"], [31, "toe"], [33, "mid"]].forEach(([i, k]) => { const p = f?.[k]; L[i + s] = p ? { x: p[0] / width, y: p[1] / height, z: 0, visibility: Math.max(0, Math.min(1, p[2])) } : { x: L[27 + s].x, y: L[27 + s].y, z: 0, visibility: 0 }; }));
  return L;
}

function makeCaller(w, ready) {
  let seq = 0; const wait = new Map(), failAll = (m) => { wait.forEach(({ no }) => no(new Error(m))); wait.clear(); };
  w.onmessage = ({ data: r }) => { if (r.ready) return ready(); const p = wait.get(r.id); if (!p) return; wait.delete(r.id); r.ok ? p.ok(r.value) : p.no(new Error(r.error)); };
  w.onerror = (e) => { e.preventDefault?.(); ready(new Error("worker")); failAll("Mesin pose berhenti tiba-tiba."); };
  const call = (m) => new Promise((ok, no) => { const id = ++seq; wait.set(id, { ok, no }); w.postMessage({ ...m, id }, m.rgba ? [m.rgba.buffer] : []); });
  call.stop = () => { w.terminate(); failAll("Mesin pose dihentikan."); }; return call;
}
async function openWorker() {
  const w = new Worker(new URL("./yolo-worker.js", import.meta.url), { type: "module" }); let call;
  await new Promise((ok, no) => { const t = setTimeout(() => no(new Error("lama")), 8000); call = makeCaller(w, (e) => { clearTimeout(t); e ? no(e) : ok(); }); });
  return call;
}
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("lama")), ms))]);

export class YoloPoseProvider {
  constructor({ model = "n" } = {}) { this.model = model; this.isSimulated = false; this.call = null; this.loaded = null; this.backend = null; this._speed(); this.reset(); }
  get name() { return NAMES[this.model]; }
  get version() { return `COCO-17 + kaki (BlazePose) · ultralytics 8.4 · ${this.backend === "webgpu" ? "WebGPU" : "WebAssembly"}`; }
  setModel(m) { this.model = NAMES[m] ? m : "n"; }
  _speed() { this.live = 0; this.ms = null; this.n = 0; }
  /** Lupakan orang yang sedang dilacak. */
  reset() { this.track = null; this.feet = null; }

  async init() {
    if (this.loaded === this.model) return;
    const want = this.model;
    if (!this.call || this.backend === "webgpu") {
      this.call?.stop?.();
      try { this.call = await openWorker(); }
      catch {   // peramban tanpa module worker: jalankan di utas utama
        const core = await import("./yolo-core.js");
        this.call = (m) => (m.type === "load" ? core.load(m.model, m.kind) : m.type === "probe" ? core.probe() : core.infer(m.rgba, m.w, m.h, m.minScore));
      }
    }
    await this.call({ type: "load", model: want, kind: "wasm" }); this.backend = "wasm"; this.loaded = want; this._speed();
    this._gpu(want).catch(() => { /* tetap memakai CPU */ });
  }
  /** Coba GPU di latar; dipakai hanya bila angkanya sama dengan CPU dan lebih cepat. Analisis tidak menunggu proses ini. */
  async _gpu(want) {
    if (this.noGpu || !globalThis.navigator?.gpu || navigator.connection?.saveData || !this.call.stop) return;
    const cpu = this.call, gpu = await openWorker();
    try {
      await within(gpu({ type: "load", model: want, kind: "webgpu" }), 60000);
      const [a, b] = [await cpu({ type: "probe" }), await within(gpu({ type: "probe" }), 15000)];
      const worst = Math.max(...a.row.map((v, i) => Math.abs(v - b.row[i])));
      if (!(worst < 2) || b.ms >= a.ms || this.call !== cpu || this.loaded !== want) throw new Error("GPU tidak dipakai");
      this.call = gpu; this.backend = "webgpu"; this._speed(); setTimeout(cpu.stop, 5000);
    } catch (e) { gpu.stop(); throw e; }
  }
  async _infer(m, redo) {
    try { return await this.call(m); }
    catch (e) {   // GPU terputus di tengah jalan: kembali ke CPU
      if (this.backend !== "webgpu") throw e;
      this.noGpu = true; this.loaded = null; await this.init(); return this.call(redo());
    }
  }

  /** Jalankan model pada sebagian gambar (roi, piksel gambar asli). Hasil sudah dalam piksel gambar asli. */
  async _people(source, roi, max) {
    const scale = Math.min(max / Math.max(roi.w, roi.h), 4), rw = Math.max(1, Math.round(roi.w * scale)), rh = Math.max(1, Math.round(roi.h * scale));
    const w = Math.ceil(rw / 32) * 32, h = Math.ceil(rh / 32) * 32, padX = Math.floor((w - rw) / 2), padY = Math.floor((h - rh) / 2);
    const c = (this.cv ||= document.createElement("canvas")); c.width = w; c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = "rgb(114,114,114)"; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = "high"; g.drawImage(source, roi.x, roi.y, roi.w, roi.h, padX, padY, rw, rh);
    const msg = () => ({ type: "infer", rgba: g.getImageData(0, 0, w, h).data, w, h, minScore: MIN_SCORE });
    const X = (x) => (x - padX) / scale + roi.x, Y = (y) => (y - padY) / scale + roi.y;
    return (await this._infer(msg(), msg)).map((p) => ({ score: p.score, box: [X(p.box[0]), Y(p.box[1]), X(p.box[2]), Y(p.box[3])], kpts: p.kpts.map(([x, y, v]) => [X(x), Y(y), v]) }));
  }
  _pack(p, width, height, extra, feet) { return { landmarks: toLandmarks(p.kpts, { scale: 1, padX: 0, padY: 0, width, height, feet }), width, height, ...extra }; }

  /** Mesin titik kaki, dimuat saat pertama kali pergelangan kaki terlihat. Bila gagal, analisis lain tetap berjalan. */
  _footEngine() {
    return (this.foot ||= (async () => {
      let call;
      try { call = await openWorker(); } catch { const core = await import("./foot-core.js"); call = (m) => (m.type === "footload" ? core.loadFoot() : core.inferFoot(m.rgba)); }
      await call({ type: "footload" }); return call;
    })().catch((e) => { this.footAt = performance.now(); this.footErr = e; this.foot = null; throw e; }));
  }
  /** Baca kaki satu orang. Hasil: geseran dari pergelangan per sisi (lihat foot.js). */
  async _readFeet(source, kpts, box) {
    const { cx, cy, size, r } = footRoi(kpts, box), n = 256, c = (this.fc ||= document.createElement("canvas")); c.width = n; c.height = n;
    const g = c.getContext("2d", { willReadFrequently: true }), k = n / size; g.fillStyle = "#000"; g.fillRect(0, 0, n, n); g.imageSmoothingQuality = "high";
    const W = source.videoWidth || source.naturalWidth || source.width, H = source.videoHeight || source.naturalHeight || source.height, x = cx - size / 2, y = cy - size / 2;
    const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(W, x + size), y1 = Math.min(H, y + size); if (x1 - x0 < 2 || y1 - y0 < 2) return [null, null];
    g.drawImage(source, x0, y0, x1 - x0, y1 - y0, (x0 - x) * k, (y0 - y) * k, (x1 - x0) * k, (y1 - y0) * k);
    const rgba = g.getImageData(0, 0, n, n).data, out = await (await this._footEngine())({ type: "foot", rgba }), up = (p) => [p[0] / k + x, p[1] / k + y, p[2]];
    return matchFeet(kpts, { score: out.score, side: out.side.map((s) => ({ ankle: up(s.ankle), heel: up(s.heel), toe: up(s.toe) })) }, r);
  }
  /** Foto: tunggu hasilnya. undefined = model kaki tidak dapat dijalankan. */
  async _photoFeet(source, p, w, h, view) {
    if (view === "superior" || !wantsFoot(p.kpts, w, h)) return [null, null];
    try { return placeFeet(p.kpts, await within(this._readFeet(source, p.kpts, p.box), 45000), footRoi(p.kpts, p.box).r); } catch { return undefined; }
  }
  /** Kamera: baca kaki di latar tanpa menahan kerangka; di antaranya titik kaki menempel pada pergelangan yang diperbarui tiap bingkai. */
  _liveFeet(source, p, w, h, view, now) {
    if (view === "superior" || !wantsFoot(p.kpts, w, h)) return [null, null];
    if (!this.footBusy && !(this.footErr && now - this.footAt < 20000)) {
      this.footBusy = true; const t0 = performance.now(), tr = this.track;
      this._readFeet(source, p.kpts, p.box).then((off) => { this.footErr = null; if (this.track && tr) { const ms = performance.now() - t0; this.feet = { off, at: t0, hold: Math.max(500, Math.min(1500, ms * 2.5)) }; } })
        .catch(() => {}).finally(() => { this.footBusy = false; });
    }
    if (this.footErr) return undefined;
    const f = this.feet; return f && now - f.at < f.hold ? placeFeet(p.kpts, f.off, footRoi(p.kpts, p.box).r) : f ? [null, null] : undefined;
  }

  /** Kamera: kunci satu orang lalu ikuti ke mana pun ia bergerak di dalam gambar. */
  async _follow(source, width, height, view) {
    const now = performance.now(), full = { x: 0, y: 0, w: width, h: height }, max = LIVE[this.live];
    let t = this.track; if (t && now - t.at > 1500) t = this.track = null;
    let p = null;
    if (t && now - t.at < 500 && t.k < 15) {            // cukup lihat area di sekitarnya: lebih cepat dan lebih teliti saat orangnya jauh
      const r = roiOf(t.box, t.vel, width, height); p = samePerson(await this._people(source, r, Math.min(max, 416)), t.box);
    }
    const local = !!p;
    if (!p) { const all = await this._people(source, full, max); p = (t && samePerson(all, t.box)) || (t && now - t.at < 700 ? null : pickPerson(all)); }
    if (!p) { this.feet = null; return null; }
    if (!t) this.feet = null;
    const c = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], v = t ? [c(p.box)[0] - c(t.box)[0], c(p.box)[1] - c(t.box)[1]] : [0, 0];
    this.track = { box: p.box, vel: v, at: now, k: local ? t.k + 1 : 0 };
    return this._pack(p, width, height, { capturedAt: now }, this._liveFeet(source, p, width, height, view, performance.now()));
  }

  async detect(source, { isStatic = false, view = "lateral" } = {}) {
    if (this.loaded !== this.model) await this.init();
    const width = source.videoWidth || source.naturalWidth || source.width, height = source.videoHeight || source.naturalHeight || source.height;
    if (!width || !height) return null;
    if (!isStatic) {                                    // ukuran masukan menyesuaikan kecepatan perangkat
      const t0 = performance.now(), r = await this._follow(source, width, height, view), dt = performance.now() - t0;
      this.ms = this.ms == null ? dt : this.ms * 0.7 + dt * 0.3; this.n++;
      if (this.n > 5 && this.ms > 140 && this.live < LIVE.length - 1) { this.live++; this.ms = null; this.n = 0; }
      return r;
    }
    const p = pickPerson(await this._people(source, { x: 0, y: 0, w: width, h: height }, PHOTO));
    if (p) return this._pack(p, width, height, {}, await this._photoFeet(source, p, width, height, view));
    if (view !== "superior" && view !== "auto") return null;
    // Foto atas yang tidak dikenali pada orientasi aslinya: coba putar, lalu kembalikan koordinatnya.
    for (const deg of [180, 90, 270]) {
      const swap = deg !== 180, cw = swap ? height : width, ch = swap ? width : height, c = document.createElement("canvas"); c.width = cw; c.height = ch;
      const g = c.getContext("2d"); g.translate(cw / 2, ch / 2); g.rotate((deg * Math.PI) / 180); g.drawImage(source, -width / 2, -height / 2, width, height);
      const q = pickPerson(await this._people(c, { x: 0, y: 0, w: cw, h: ch }, PHOTO)); if (!q) continue;
      const a = (-deg * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
      q.kpts = q.kpts.map(([x, y, v]) => [(x - cw / 2) * cos - (y - ch / 2) * sin + width / 2, (x - cw / 2) * sin + (y - ch / 2) * cos + height / 2, v]);
      return this._pack(q, width, height, { rotatedBy: deg });
    }
    return null;
  }
  dispose() { this.foot?.then((c) => c.stop?.()).catch(() => {}); this.foot = null; this.call?.stop?.(); this.call = null; this.loaded = null; }
}
