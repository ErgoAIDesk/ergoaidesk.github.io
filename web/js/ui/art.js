// Ilustrasi asli berbasis SVG: satu tokoh duduk di meja kerja yang sendinya dihitung dari pose (0 = membungkuk, 1 = tegak).
// Dipakai di masuk, beranda, kepala halaman, edukasi, dan layar analisis. Murni hiasan (aria-hidden), bukan hasil pengukuran.
import { h } from "./dom.js";
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const mix = (a, b, t) => a + (b - a) * t;

const POSE = {
  slouch: { hip: [132, 204], sh: [160, 134], hd: [196, 104], el: [168, 178], wr: [212, 166], kn: [206, 206], an: [190, 268], bend: -26, tilt: 26, scr: 26 },
  upright: { hip: [128, 204], sh: [124, 122], hd: [134, 80], el: [134, 172], wr: [196, 166], kn: [206, 204], an: [208, 268], bend: 6, tilt: 0, scr: 0 },
  stretch: { hip: [128, 204], sh: [122, 120], hd: [130, 79], el: [138, 68], wr: [128, 20], kn: [206, 204], an: [208, 268], bend: 8, tilt: -10, scr: 0 }
};
const blend = (A, B, t) => { const o = {}; for (const k in A) o[k] = Array.isArray(A[k]) ? [mix(A[k][0], B[k][0], t), mix(A[k][1], B[k][1], t)] : mix(A[k], B[k], t); return o; };
const FOCUS = { head: "hd", elbow: "el", trunk: "sh", knee: "kn", hip: "hip" };

const markup = (desk) => `<svg viewBox="0 0 380 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
<ellipse class="a-floor" cx="190" cy="282" rx="168" ry="12"/>
${desk ? `<g class="a-room"><rect class="a-win" x="214" y="14" width="0" height="0" rx="12"/><g class="a-plant"><path class="a-pot" d="M328 172h30l-5-28h-20z"/><path class="a-leaf" d="M343 146c-4-26-22-30-26-32 0 18 8 28 26 32z"/><path class="a-leaf l2" d="M343 146c2-30 18-38 24-42 2 22-6 36-24 42z"/><path class="a-leaf l3" d="M343 146c-6-20-2-40 2-50 8 14 8 34-2 50z"/></g></g>` : ""}
<g class="a-chair"><path d="M96 118q-12 48 0 96" fill="none" stroke-width="15" stroke-linecap="round"/><path d="M98 224h82" stroke-width="16" stroke-linecap="round"/><path d="M138 230v34M108 276l30-14 30 14" fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>
${desk ? `<g class="a-desk"><rect x="186" y="174" width="180" height="11" rx="5.5"/><path d="M350 184v94" stroke-width="9" stroke-linecap="round"/></g>
<g class="a-screen"><path class="a-stand" d="M284 172h36M302 172v-34" stroke-width="7" stroke-linecap="round" fill="none"/><path class="a-beam" d="M284 76L150 60v50L284 128z"/><rect class="a-mon" x="284" y="58" width="14" height="88" rx="6"/></g><rect class="a-kb" x="196" y="167" width="46" height="7" rx="3.5"/>` : ""}
<g class="a-man"><path class="p-leg" fill="none" stroke-width="30"/><path class="p-shin" fill="none" stroke-width="22"/><path class="p-shoe" fill="none" stroke-width="15"/>
<path class="p-neck" fill="none" stroke-width="17"/><path class="p-body" fill="none" stroke-width="50"/>
<g class="p-head"><circle r="25" class="skin"/><path class="hair" d="M-25 4C-34-34 14-42 24-14 8-18-4-14-8-6c-2 8-6 12-9 20-4-2-6-6-8-10z"/><circle class="eye" cx="13" cy="-1" r="2.6"/><path class="smile" d="M9 11q6 4 11-1" fill="none"/><circle class="skin" cx="-6" cy="3" r="5"/></g>
<path class="p-arm" fill="none" stroke-width="19"/><path class="p-fore" fill="none" stroke-width="15"/><circle class="p-hand skin" r="9"/></g>
<g class="a-sk"><path class="sk-l" fill="none"/>${"<circle class=\"sk-j\" r=\"5.5\"/>".repeat(7)}</g><circle class="a-ping" r="13"/></svg>`;

/** Tokoh yang bisa dipose. opt: { desk, skeleton, focus, t } */
export function Figure({ desk = true, skeleton = true, focus = null, t = 1, cls = "" } = {}) {
  const el = h("div", { class: `art ${skeleton ? "" : "no-sk"} ${focus ? "has-focus" : ""} ${cls}`, "aria-hidden": "true" }); el.innerHTML = markup(desk);
  const q = (s) => el.querySelector(s), J = [...el.querySelectorAll(".sk-j")], sk = q(".sk-l"), scr = q(".a-screen"), ping = q(".a-ping");
  function draw(p, good) {
    const P = (a) => `${a[0].toFixed(1)} ${a[1].toFixed(1)}`, mid = [(p.hip[0] + p.sh[0]) / 2 + p.bend, (p.hip[1] + p.sh[1]) / 2];
    q(".p-leg").setAttribute("d", `M${P(p.hip)}L${P(p.kn)}`); q(".p-shin").setAttribute("d", `M${P(p.kn)}L${P(p.an)}`);
    q(".p-shoe").setAttribute("d", `M${P(p.an)}l18 4`);
    q(".p-body").setAttribute("d", `M${P(p.hip)}Q${P(mid)} ${P([p.sh[0], p.sh[1] + 12])}`); q(".p-neck").setAttribute("d", `M${P(p.sh)}L${P(p.hd)}`);
    q(".p-head").setAttribute("transform", `translate(${P(p.hd)}) rotate(${p.tilt.toFixed(1)})`);
    q(".p-arm").setAttribute("d", `M${P([p.sh[0], p.sh[1] + 8])}L${P(p.el)}`); q(".p-fore").setAttribute("d", `M${P(p.el)}L${P(p.wr)}`);
    q(".p-hand").setAttribute("transform", `translate(${P(p.wr)})`);
    sk.setAttribute("d", `M${P(p.hd)}L${P(p.sh)}L${P(p.hip)}L${P(p.kn)}L${P(p.an)}M${P(p.sh)}L${P(p.el)}L${P(p.wr)}`);
    [p.hd, p.sh, p.hip, p.kn, p.an, p.el, p.wr].forEach((a, i) => J[i].setAttribute("transform", `translate(${P(a)})`));
    if (scr) scr.setAttribute("transform", `translate(0 ${p.scr.toFixed(1)})`);
    if (focus) ping.setAttribute("transform", focus === "monitor" ? "translate(291 100)" : `translate(${P(p[FOCUS[focus]] || p.sh)})`);
    el.style.setProperty("--good", good.toFixed(3)); el.classList.toggle("good", good > 0.72);
  }
  const api = {
    el,
    set(v) { const k = Math.max(0, Math.min(1, v)); draw(blend(POSE.slouch, POSE.upright, k), k); },
    stretch(v) { draw(blend(POSE.upright, POSE.stretch, Math.max(0, Math.min(1, v))), 1); },
    /** Animasi berulang; berhenti sendiri saat keluar layar atau dilepas dari halaman. */
    loop(kind = "posture") {
      if (reduced()) { kind === "stretch" ? api.stretch(1) : api.set(1); return api; }
      let on = false, seen = false, raf = 0, last = 0; const ease = (x) => x * x * (3 - 2 * x);
      const step = (now) => {
        raf = 0; if (!on) return; if (!el.isConnected) { if (seen) { io.disconnect(); return; } } else seen = true;
        if (now - last > 30) {
          last = now; const c = (now / 1000) % 7, k = c < 1.4 ? 0 : c < 2.8 ? ease((c - 1.4) / 1.4) : c < 5.8 ? 1 : 1 - ease((c - 5.8) / 1.2);
          kind === "stretch" ? api.stretch(k) : kind === "breathe" ? api.set(.93 + Math.sin(now / 900) * .07) : api.set(k);
        }
        raf = requestAnimationFrame(step);
      };
      const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(step); }); io.observe(el);
      return api;
    }
  };
  api.set(t); return api;
}

const SPOT = {
  history: `<path class="s-soft" d="M20 150h200"/><rect class="s-bar b1" x="38" y="96" width="26" height="54" rx="8"/><rect class="s-bar b2" x="78" y="74" width="26" height="76" rx="8"/><rect class="s-bar b3" x="118" y="52" width="26" height="98" rx="8"/><rect class="s-bar b4" x="158" y="28" width="26" height="122" rx="8"/><path class="s-line" d="M50 84L90 60 130 40 172 16"/><g class="s-float"><circle class="s-white" cx="204" cy="104" r="30"/><path class="s-ink" d="M204 86v19l12 8"/></g>`,
  profile: `<g class="s-float"><rect class="s-white" x="40" y="26" width="150" height="112" rx="20"/><circle class="s-fill" cx="82" cy="70" r="20"/><path class="s-fill" d="M52 122c2-34 58-34 60 0z"/><path class="s-ink" d="M130 62h40M130 82h40M130 102h24"/></g><g class="s-spin"><circle class="s-sun" cx="200" cy="124" r="22"/><path class="s-ray" d="M200 90v-9M200 158v9M166 124h-9M234 124h9M176 100l-6-6M224 148l6 6M224 100l6-6M176 148l-6 6"/></g>`,
  privacy: `<g class="s-float"><path class="s-fill" d="M120 12l68 24v48c0 40-32 62-68 76-36-14-68-36-68-76V36z"/><path class="s-check" d="M90 86l22 22 40-44"/></g><circle class="s-orb" cx="36" cy="120" r="9"/><circle class="s-orb o2" cx="214" cy="46" r="12"/>`
};
export function spot(name) { const el = h("div", { class: "art spot", "aria-hidden": "true" }); el.innerHTML = `<svg viewBox="0 0 250 176" focusable="false">${SPOT[name]}</svg>`; return el; }

/** Hiasan di kanan kepala halaman. */
export function headArt(kind) {
  const w = h("div", { class: "head-art", "aria-hidden": "true" });
  w.append(SPOT[kind] ? spot(kind) : Figure({ focus: kind === "learn" ? "trunk" : null }).loop(kind === "learn" ? "stretch" : "posture").el);
  return w;
}
const EDU = { "Dasar": {}, "Siku & lengan": { focus: "elbow" }, "Kursi & badan": { focus: "trunk" }, "Kaki": { focus: "knee" }, "Kepala & leher": { focus: "head" }, "Monitor": { focus: "monitor" } };
export function eduArt(topic) {
  if (topic === "Kebiasaan") return Figure({ skeleton: false }).loop("stretch").el;
  if (!EDU[topic]) return Figure({ cls: "scan" }).el;
  return Figure({ ...EDU[topic], skeleton: topic === "Dasar" }).el;
}

/* ---------- beranda: cerita postur yang mengikuti gulir ---------- */
export function PostureStory() {
  const fig = Figure({ t: 0 }), bar = h("span", { class: "story-fill" });
  const steps = [
    ["Mendekat ke layar", "Punggung melengkung dan kepala maju. Kerangka berwarna jingga menandai posisi yang perlu diperhatikan."],
    ["Atur meja dan layar", "Naikkan layar, dekatkan papan ketik, lalu mundur sampai punggung tertopang sandaran."],
    ["Duduk lebih netral", "Kepala kembali di atas bahu dan siku lebih terbuka. Kerangka berubah hijau."]
  ].map(([a, b], i) => h("li", { class: "story-step" }, h("span", { class: "story-n", "aria-hidden": "true" }, i + 1), h("div", {}, h("h3", {}, a), h("p", {}, b))));
  const el = h("section", { class: "story" },
    h("div", { class: "story-art" }, fig.el, h("div", { class: "story-bar", "aria-hidden": "true" }, bar), h("p", { class: "story-cap" }, "Ilustrasi. Gulir untuk mengubah postur.")),
    h("div", { class: "story-text" }, h("p", { class: "eyebrow" }, "Gulir dan lihat"), h("h2", {}, "Dari membungkuk ke posisi netral"), h("ol", {}, steps)));
  let tick = 0;
  const upd = () => {
    tick = 0; if (!el.isConnected) return;
    const mid = innerHeight * .62, a = steps[0].getBoundingClientRect(), b = steps[2].getBoundingClientRect();
    const k = Math.max(0, Math.min(1, (mid - a.top) / Math.max(1, b.top + b.height * .5 - a.top)));
    fig.set(k); bar.style.transform = `scaleX(${k})`; const at = (s) => { const r = s.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - innerHeight * .55); }; const cur = [0, 1, 2].reduce((m, i) => (at(steps[i]) < at(steps[m]) ? i : m), 0); steps.forEach((s, i) => s.classList.toggle("on", i === cur));
  };
  const on = () => { tick ||= requestAnimationFrame(upd); };
  addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); requestAnimationFrame(upd);
  return { el, destroy() { removeEventListener("scroll", on); removeEventListener("resize", on); } };
}

/* ---------- beranda: jeda 30 detik ---------- */
export function BreakTimer() {
  const fig = Figure({ skeleton: false }), LEN = 30, R = 2 * Math.PI * 52;
  const PH = ["Angkat kedua lengan, tarik napas", "Turunkan lengan, lemaskan bahu", "Alihkan pandangan dari layar"];
  const num = h("span", { class: "brk-num" }, "30"), say = h("p", { class: "brk-say", "aria-live": "polite" }, "Siap untuk jeda singkat?");
  const ring = h("div", { class: "brk-ring" }); ring.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="r0" cx="60" cy="60" r="52"/><circle class="r1" cx="60" cy="60" r="52" stroke-dasharray="${R}" stroke-dashoffset="0"/></svg>`; ring.append(num);
  const r1 = ring.querySelector(".r1"), lab = h("span", {}, "Mulai jeda"), btn = h("button", { class: "btn primary", type: "button", onclick: () => (t0 ? stop("Siap untuk jeda singkat?") : start()) }, lab);
  let t0 = 0, raf = 0, ph = -1;
  function stop(text) { cancelAnimationFrame(raf); t0 = 0; ph = -1; num.textContent = String(LEN); r1.setAttribute("stroke-dashoffset", "0"); lab.textContent = "Mulai jeda"; say.textContent = text; fig.set(1); }
  function start() {
    t0 = performance.now(); lab.textContent = "Hentikan";
    const step = (now) => {
      if (!el.isConnected) { t0 = 0; return; } const s = Math.max(0, (now - t0) / 1000); if (s >= LEN) { stop("Selesai. Lanjutkan dengan posisi yang nyaman."); return; }
      const p = Math.floor(s / 10); if (p !== ph) { ph = p; say.textContent = PH[p]; }
      const left = String(Math.ceil(LEN - s)); if (num.textContent !== left) num.textContent = left; r1.setAttribute("stroke-dashoffset", String(R * s / LEN));
      fig.stretch(p === 0 ? Math.min(1, s / 2.5) : p === 1 ? Math.max(0, 1 - (s - 10) / 2.5) : 0); raf = requestAnimationFrame(step);
    }; raf = requestAnimationFrame(step);
  }
  const el = h("section", { class: "brk" }, fig.el, h("div", { class: "brk-body" }, h("p", { class: "eyebrow" }, "Jeda 30 detik"), h("h2", {}, "Bergerak sebentar, sekarang"),
    h("p", { class: "muted" }, "Posisi terbaik pun perlu diselingi gerak. Ikuti gerakan ringan ini dan hentikan bila terasa nyeri."), h("div", { class: "brk-row" }, ring, h("div", {}, say, btn))));
  return { el, destroy() { cancelAnimationFrame(raf); } };
}
