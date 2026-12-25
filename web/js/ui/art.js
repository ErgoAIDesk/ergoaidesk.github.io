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
${desk ? `<g class="a-plant"><path class="a-leaf" d="M343 142c-6-24-24-30-30-30 0 20 12 30 30 30z"/><path class="a-leaf l2" d="M343 142c0-28 18-38 26-40 2 24-8 38-26 40z"/><path class="a-leaf l3" d="M343 144c-10-20-6-42 1-54 10 14 12 36-1 54z"/><path class="a-pot" d="M327 142h32q-1 32-16 32t-16-32z"/></g>` : ""}
<g class="a-chair"><path d="M97 122q-13 44 2 88" fill="none" stroke-width="17" stroke-linecap="round"/><path d="M100 225h76" stroke-width="18" stroke-linecap="round"/><path d="M138 232v32M108 278q2-14 30-14t30 14" fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>
${desk ? `<g class="a-desk"><path class="leg" d="M212 184l-6 94M346 184l8 94" stroke-width="8" stroke-linecap="round"/><rect x="188" y="173" width="182" height="13" rx="6.5"/></g>
<g class="a-screen"><path class="a-stand" d="M286 171h34M303 171v-36" stroke-width="7" stroke-linecap="round" fill="none"/><path class="a-beam" d="M286 74L176 66v44l110 18z"/><rect class="a-mon" x="286" y="54" width="13" height="90" rx="6.5"/></g><rect class="a-kb" x="198" y="166" width="46" height="7" rx="3.5"/><g class="a-mug"><path d="M255 152h20v15q0 6-6 6h-8q-6 0-6-6z"/><path class="ear" d="M275 156q8 0 8 6t-8 6" fill="none" stroke-width="3.5"/><path class="steam" d="M261 146q-4-6 0-11t0-10M269 146q-4-6 0-11t0-10" fill="none" stroke-width="2.4" stroke-linecap="round"/></g>` : ""}
<g class="a-man"><path class="p-leg" fill="none" stroke-width="31"/><path class="p-shin" fill="none" stroke-width="23"/><path class="p-shoe" fill="none" stroke-width="15"/>
<path class="p-neck" fill="none" stroke-width="16"/><path class="p-body" fill="none" stroke-width="52"/>
<g class="p-head"><path class="hair back" d="M-27 2C-32-26-10-37 8-33c14 3 20 12 18 18-8-5-18-5-26-2-3 9-6 17-7 27-11 1-19-2-20-8z"/><circle r="24.5" class="skin"/><path class="hair" d="M-25 6C-33-22-14-36 6-33c13 2 20 10 19 17-9-4-19-4-27 0-2 7-4 13-8 18-5-1-9 0-15 4z"/><circle class="skin" cx="-6" cy="4" r="5.4"/><path class="eye" d="M10 0q3 2.600 6 0" fill="none"/><circle class="eye-o" cx="13" cy="0" r="2.7"/><circle class="cheek" cx="8" cy="9" r="4.200"/><path class="mouth" d="M12 12q4 3 8 0" fill="none"/></g>
<path class="p-arm" fill="none" stroke-width="20"/><path class="p-fore" fill="none" stroke-width="16"/><circle class="p-hand skin" r="8.500"/></g>
<g class="a-sk"><path class="sk-l" fill="none"/>${"<circle class=\"sk-j\" r=\"4.6\"/>".repeat(7)}</g><circle class="a-ping" r="13"/></svg>`;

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
    q(".mouth").setAttribute("d", `M11 ${(13 - good * 1.5).toFixed(1)}q4.500 ${(-2.5 + good * 7).toFixed(1)} 9 0`);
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

/* ---------- ruangan: pembuka beranda dan layar masuk ---------- */
const CAT = `<svg viewBox="0 0 150 84" aria-hidden="true" focusable="false"><path class="c-tail" d="M22 66q-20-2-14-18t18-4" fill="none" stroke-width="9" stroke-linecap="round"/><path class="c-body" d="M18 76q-6-40 38-42 44-2 60 42z"/><path class="c-spot" d="M40 38q16-8 32-2-4 16-18 16t-14-14z"/><g class="c-head"><path class="c-body" d="M88 34l2-20 13 9q8-2 16 0l13-9 2 20q6 26-22 27-28-1-24-27z"/><path class="c-in" d="M93 22l6 5-5 5zM129 22l-6 5 5 5z"/><path class="c-shut" d="M98 42q4 4 8 0M116 42q4 4 8 0" fill="none"/><g class="c-open"><circle cx="102" cy="41" r="3"/><circle cx="120" cy="41" r="3"/></g><path class="c-nose" d="M108.500 47h5l-2.500 3z"/><path class="c-shut m" d="M106 53q2.500 2.500 5 0 2.500 2.500 5 0" fill="none"/></g></svg>`;
const WINDOW = `<svg viewBox="0 0 260 250" aria-hidden="true" focusable="false"><defs><clipPath id="win"><path d="M20 236V118a110 104 0 0 1 220 0v118z"/></clipPath></defs><g clip-path="url(#win)"><rect class="w-sky" width="260" height="250"/><circle class="w-sun" cx="176" cy="92" r="30"/><g class="w-stars"><circle cx="70" cy="66" r="2.500"/><circle cx="112" cy="46" r="2"/><circle cx="98" cy="104" r="2"/><circle cx="214" cy="140" r="2"/><circle cx="56" cy="128" r="2"/></g><g class="w-cloud"><ellipse cx="82" cy="112" rx="34" ry="13"/><ellipse cx="98" cy="102" rx="20" ry="15"/></g><path class="w-hill" d="M0 200q60-52 130-18t140-26v100H0z"/><path class="w-hill h2" d="M0 224q90-40 150-8t120-6v50H0z"/></g><path class="w-frame" d="M20 236V118a110 104 0 0 1 220 0v118zM130 16v220M22 138h216" fill="none"/><path class="w-sill" d="M8 238h244"/></svg>`;

/** Ruang kerja yang tenang: jendela, lampu, kucing, dan tokoh yang duduknya bisa diluruskan. */
export function Room({ slider = true } = {}) {
  const fig = Figure({ t: 0, cls: "room-fig" }), part = (cls, svg) => { const e = h("div", { class: cls, "aria-hidden": "true" }); e.innerHTML = svg; return e; };
  const cat = part("room-cat", CAT);
  const el = h("div", { class: "room" }, h("div", { class: "room-floor", "aria-hidden": "true" }), part("room-win", WINDOW),
    part("room-lamp", `<svg viewBox="0 0 90 150" focusable="false"><path class="l-cord" d="M45 0v96"/><path class="l-shade" d="M45 90q32 2 38 40H7q6-38 38-40z"/><path class="l-bulb" d="M33 131a12 10 0 0 0 24 0z"/></svg>`), fig.el, cat);
  const set = (v) => { fig.set(v); el.classList.toggle("awake", v > 0.72); };
  let raf = 0, moved = false;
  if (slider) {
    const inp = h("input", { type: "range", min: "0", max: "100", value: "0", "aria-label": "Luruskan duduknya", oninput: () => { moved = true; cancelAnimationFrame(raf); set(inp.value / 100); } });
    el.append(h("label", { class: "room-slide" }, h("span", {}, "Geser untuk meluruskan duduknya"), inp));
    if (reduced()) { inp.value = "100"; set(1); }
    else {   // sekali di awal: tokoh menegakkan diri, lalu menunggu disentuh
      const t0 = performance.now() + 900, step = (now) => {
        if (moved) return; const k = Math.max(0, Math.min(1, (now - t0) / 1500)), e = k * k * (3 - 2 * k); set(e); inp.value = String(Math.round(e * 100));
        if (k < 1) raf = requestAnimationFrame(step);
      }; raf = requestAnimationFrame(step);
    }
  } else { fig.loop(); el.classList.add("awake"); }
  return { el, destroy() { cancelAnimationFrame(raf); } };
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
