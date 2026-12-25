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

const markup = (desk) => `<svg viewBox="0 0 380 290" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
<path class="a-ground" d="M40 280h320" stroke-width="3" stroke-linecap="round"/>
<g class="a-chair"><path d="M138 232v30" stroke-width="8" stroke-linecap="round"/><path class="base" d="M106 274l32-10 32 10" fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle class="wheel" cx="106" cy="275" r="5"/><circle class="wheel" cx="170" cy="275" r="5"/><path class="back" d="M99 118q-9 46 3 92" fill="none" stroke-width="12" stroke-linecap="round"/><path class="back" d="M102 226h76" stroke-width="14" stroke-linecap="round"/></g>
${desk ? `<g class="a-desk"><path class="leg" d="M216 184v94M352 184v94" stroke-width="6" stroke-linecap="round"/><rect x="190" y="174" width="178" height="10" rx="3"/></g>
<g class="a-screen"><path class="a-stand" d="M288 172h32M304 172v-36" stroke-width="6" stroke-linecap="round" fill="none"/><rect class="a-mon" x="290" y="54" width="9" height="88" rx="4"/></g><rect class="a-kb" x="200" y="168" width="44" height="5" rx="2.5"/><g class="a-plant"><path class="a-leaf" d="M344 148c-3-20-14-28-20-31 0 16 6 27 20 31z"/><path class="a-leaf l2" d="M344 148c1-22 12-31 18-34 2 18-4 30-18 34z"/><path class="a-pot" d="M333 148h22l-3 25h-16z"/></g>` : ""}
<g class="a-man"><path class="p-leg" fill="none" stroke-width="27"/><path class="p-shin" fill="none" stroke-width="20"/><path class="p-shoe" fill="none" stroke-width="12"/>
<path class="p-neck" fill="none" stroke-width="14"/><path class="p-body" fill="none" stroke-width="44"/>
<g class="p-head"><ellipse class="skin" rx="17.500" ry="20.500"/><path class="skin" d="M16-1q7 5 1 8z"/><path class="hair" d="M-18 8C-25-14-14-28 3-27c12 1 18 8 16 15-8-3-15-3-21-1-1 6-3 9-5 12-3-2-6 0-5 4 0 3-2 5-6 5z"/></g>
<path class="p-arm" fill="none" stroke-width="17"/><path class="p-fore" fill="none" stroke-width="13"/><circle class="p-hand skin" r="7.500"/></g>
<g class="a-sk"><path class="sk-l" fill="none"/>${"<circle class=\"sk-j\" r=\"4.6\"/>".repeat(7)}${"<circle class=\"sk-j sk-f\" r=\"3.2\"/>".repeat(2)}</g><circle class="a-ping" r="13"/></svg>`;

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
    const foot = (dx, dy) => [p.an[0] + dx, p.an[1] + dy];
    sk.setAttribute("d", `M${P(p.hd)}L${P(p.sh)}L${P(p.hip)}L${P(p.kn)}L${P(p.an)}L${P(foot(11, 4))}L${P(foot(21, 6))}M${P(p.sh)}L${P(p.el)}L${P(p.wr)}`);
    [p.hd, p.sh, p.hip, p.kn, p.an, p.el, p.wr, foot(11, 4), foot(21, 6)].forEach((a, i) => J[i].setAttribute("transform", `translate(${P(a)})`));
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
  api.pose = (k) => blend(POSE.slouch, POSE.upright, k);
  api.set(t); return api;
}

const SPOT = {
  history: `<path class="s-soft" d="M20 150h200"/><rect class="s-bar b1" x="38" y="96" width="26" height="54" rx="8"/><rect class="s-bar b2" x="78" y="74" width="26" height="76" rx="8"/><rect class="s-bar b3" x="118" y="52" width="26" height="98" rx="8"/><rect class="s-bar b4" x="158" y="28" width="26" height="122" rx="8"/><path class="s-line" d="M50 84L90 60 130 40 172 16"/><g class="s-float"><circle class="s-white" cx="204" cy="104" r="30"/><path class="s-ink" d="M204 86v19l12 8"/></g>`,
  profile: `<g class="s-float"><rect class="s-white" x="40" y="26" width="150" height="112" rx="20"/><circle class="s-fill" cx="82" cy="70" r="20"/><path class="s-fill" d="M52 122c2-34 58-34 60 0z"/><path class="s-ink" d="M130 62h40M130 82h40M130 102h24"/></g>`,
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

/* ---------- pratinjau: contoh pembacaan postur (beranda dan layar masuk) ---------- */
const deg = (r) => Math.round((r * 180) / Math.PI);
const angleAt = (a, b, c) => deg(Math.acos(Math.max(-1, Math.min(1, ((a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1])) / (Math.hypot(a[0] - b[0], a[1] - b[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]))))));
const leanOf = (from, to) => Math.abs(deg(Math.atan2(to[0] - from[0], from[1] - to[1])));

/** Tokoh dengan label sudut yang ikut berubah. Angkanya dihitung dari gambar ini saja, sebagai contoh tampilan. */
export function Preview() {
  const fig = Figure({ t: 0 }), tag = (n) => { const v = h("strong", {}, "0°"); return { n, v, el: h("span", { class: "pv-tag" }, h("span", {}, n), v) }; };
  const T = { head: tag("Kepala"), trunk: tag("Punggung"), elbow: tag("Siku") };
  const btns = ["Membungkuk", "Netral"].map((x, i) => h("button", { type: "button", class: "pv-btn", "aria-pressed": "false", onclick: () => { auto = false; go(i); } }, x));
  const el = h("div", { class: "preview" }, h("div", { class: "pv-stage" }, fig.el, T.head.el, T.trunk.el, T.elbow.el),
    h("div", { class: "pv-bar" }, h("div", { class: "pv-seg", role: "group", "aria-label": "Contoh postur" }, btns), h("span", { class: "pv-note" }, "Contoh tampilan")));
  let k = 0, target = 0, raf = 0, auto = true, timer = 0;
  const put = (t, [x, y], text) => { t.el.style.left = `${(x / 380) * 100}%`; t.el.style.top = `${(y / 290) * 100}%`; if (t.v.textContent !== text) t.v.textContent = text; };
  function draw() {
    fig.set(k); const p = fig.pose(k); el.classList.toggle("good", k > 0.72);
    put(T.head, [p.hd[0] + 30, p.hd[1] - 26], `${leanOf(p.sh, p.hd)}°`); put(T.trunk, [p.sh[0] - 42, (p.sh[1] + p.hip[1]) / 2], `${leanOf(p.hip, p.sh)}°`); put(T.elbow, [p.el[0] + 26, p.el[1] + 26], `${angleAt(p.sh, p.el, p.wr)}°`);
  }
  function go(i) {
    target = i; btns.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i))); cancelAnimationFrame(raf);
    if (reduced()) { k = target; draw(); return; }
    const from = k, t0 = performance.now(), step = (now) => { const x = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - x, 4); k = from + (target - from) * e; draw(); if (x < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  draw(); go(0);
  if (reduced()) go(1); else { timer = setTimeout(() => auto && go(1), 1100); }
  return { el, destroy() { cancelAnimationFrame(raf); clearTimeout(timer); } };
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
  const el = h("section", { class: "brk" }, fig.el, h("div", { class: "brk-body" }, h("h2", {}, "Jeda dulu 30 detik"),
    h("p", { class: "muted" }, "Duduk sebaik apa pun tetap perlu diselingi gerak. Ikuti gerakan ringan ini, dan hentikan bila terasa nyeri."), h("div", { class: "brk-row" }, ring, h("div", {}, say, btn))));
  return { el, destroy() { cancelAnimationFrame(raf); } };
}
