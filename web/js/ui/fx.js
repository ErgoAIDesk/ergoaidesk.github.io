// Gerak saat menggulir. Beranda: tiap bagian adalah panel yang naik menutupi panel sebelumnya. Semua halaman: isi muncul saat
// masuk layar dan menghilang lagi saat keluar, ke dua arah. Mati bila perangkat memakai "kurangi gerak".
import { setAttr } from "./dom.js";
const reduced = () => typeof matchMedia !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const ITEMS = [".panel-in > *:not(.honest):not(.asks):not(.h3d):not(.steps):not(.brk)", ".honest > div", ".asks > h2", ".steps > li", ".h3d > *", ".brk > *", ".analyzed > li", ".faq",
  ".view:not(.analysis):not(.home):not(.auth) > .card", ".view-head > *", ".edu-list > *", ".hlist > *", ".view-sec > *", ".result-grid .card", ".analysis > .card"].join(",");
let io = null, panels = [];

/** Dipanggil setelah setiap halaman dirender. */
export function scan(main) {
  io?.disconnect(); io = null; panels = [];
  cancelAnimationFrame(anim); anim = 0; if (!main) return;
  panels = [...main.querySelectorAll(".panel")]; makeDots(main); layout();
  if (reduced() || typeof IntersectionObserver !== "function") return;
  io = new IntersectionObserver((es) => {
    let n = 0;
    for (const e of es) {
      const c = e.target.classList;
      if (e.isIntersecting) { e.target.style.setProperty("--d", `${Math.min(n++, 6) * 65}ms`); c.add("in"); }
      else { e.target.style.setProperty("--d", "0ms"); c.toggle("above", e.boundingClientRect.top < 0); c.remove("in"); }
    }
  }, { rootMargin: "-5% 0px -7% 0px" });
  main.querySelectorAll(ITEMS).forEach((el) => { if (el.closest(".stage")) return; el.classList.add("pop"); io.observe(el); });
}

const dock = () => (innerWidth < 960 ? 70 : 0), head = () => document.querySelector(".topbar")?.offsetHeight ?? 0;
const viewH = () => document.documentElement.clientHeight;      // tidak berubah saat bilah alamat ponsel menyusut
let stops = [], starts = [], dots = null, anim = 0;

/** Titik berhenti gulir: awal tiap panel; panel yang lebih tinggi dari layar mendapat perhentian tambahan agar semua isinya terbaca. */
export function stopsFor(heights, { home, header, room, max }) {
  const out = [], first = []; let y = home;
  heights.forEach((h, i) => {
    const s = i ? y - header : 0, end = y + h - room, extra = end - s, small = extra <= 110; first.push(out.length);
    out.push(i && small && extra > 0 ? end : s);            // lebih tinggi sedikit saja: cukup satu perhentian (yang terpotong hanya ruang kosong)
    if (!i && small && extra > 40) out.push(end);           // bagian awal: sisa isinya tetap dapat dicapai
    if (!small) { const n = Math.ceil(extra / ((room - header) * 0.85)); for (let k = 1; k <= n; k++) out.push(s + (extra * k) / n); }
    y += h;
  });
  return { stops: out.map((v) => Math.round(Math.max(0, Math.min(max, v)))), first };
}
function layout() {
  if (!panels.length) return;
  const H = head(), room = viewH() - dock(), box = panels[0].parentElement;
  const home = box.getBoundingClientRect().top + scrollY;
  panels[0].style.minHeight = `${Math.max(0, room - home)}px`;      // bagian awal tepat mengisi sisa layar, dengan atau tanpa pita mode tamu
  for (const p of panels) p.style.top = `${Math.min(H, room - p.offsetHeight)}px`;
  ({ stops, first: starts } = stopsFor(panels.map((p) => p.offsetHeight), { home, header: H, room, max: document.documentElement.scrollHeight - viewH() }));
  paint();
}
function paint() {
  const cur = nearest(scrollY); let pi = 0; starts.forEach((s, i) => { if (s <= cur) pi = i; });
  dots?.querySelectorAll("button").forEach((d, i) => d.setAttribute("aria-current", String(i === pi)));
  document.body.classList.toggle("on-deep", !!panels[pi]?.classList.contains("p-brk"));
  if (reduced()) return; const room = viewH() - dock(), H = head();
  panels.forEach((p, i) => { const nx = panels[i + 1]; if (nx) p.style.setProperty("--k", Math.max(0, Math.min(1, 1 - (nx.getBoundingClientRect().top - H) / (room - H))).toFixed(3)); });
}
const nearest = (y) => stops.reduce((m, v, i) => (Math.abs(v - y) < Math.abs(stops[m] - y) ? i : m), 0);
/** Perhentian berikutnya menurut arah; dari posisi di tengah, lanjut ke yang terdekat di arah itu. */
export const nextStop = (list, y, dir) => { if (dir > 0) { const i = list.findIndex((v) => v > y + 4); return i < 0 ? null : i; } for (let i = list.length - 1; i >= 0; i--) if (list[i] < y - 4) return i; return null; };

function glide(to, fromTouch = false) {
  cancelAnimationFrame(anim); const from = scrollY, dist = to - from;
  if (Math.abs(dist) < 2) { anim = 0; return; }
  if (reduced()) { scrollTo(0, to); anim = 0; return; }
  const t0 = performance.now(), dur = fromTouch ? Math.min(620, 260 + Math.abs(dist) * 0.5) : Math.min(1000, 620 + Math.abs(dist) * 0.16);
  const step = (now) => {
    const x = Math.min(1, Math.max(0, (now - t0) / dur)), e = fromTouch ? 1 - (1 - x) ** 3.2 : x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2;
    scrollTo(0, from + dist * e); if (x < 1) anim = requestAnimationFrame(step); else anim = 0;
  };
  anim = requestAnimationFrame(step);
}
export const goPanel = (i) => { if (stops.length) glide(stops[starts[Math.max(0, Math.min(starts.length - 1, i))]]); };

/** Satu gerakan roda/trackpad = satu perpindahan. Sisa momentum trackpad diabaikan sampai ada gerakan baru. */
function paging() {
  const active = () => panels.length && !reduced() && !document.querySelector(".overlay");
  let lastT = 0, lastA = 0, acc = 0, used = false;
  addEventListener("wheel", (e) => {
    if (!active() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), a = Math.abs(d), now = performance.now(), gap = now - lastT;
    const fresh = gap > 140 || a > lastA * 1.6 + 6 || (a >= 90 && a >= lastA);      // gerakan baru: ada jeda, menguat, atau klik roda mouse
    lastT = now; lastA = a; if (gap > 140) { acc = 0; used = false; }
    if (anim) { used = true; return; }
    if (used && !fresh) return;
    acc = used ? d : acc + d; if (Math.abs(acc) < 10) return;
    const i = nextStop(stops, scrollY, Math.sign(acc)); acc = 0; used = true; if (i != null) glide(stops[i]);
  }, { passive: false });
  addEventListener("keydown", (e) => {
    if (!active() || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.("input,select,textarea,canvas,button,a,summary") && (e.key === " " || e.key.startsWith("Arrow"))) return;
    const dir = { ArrowDown: 1, PageDown: 1, " ": e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (e.key === "Home" || e.key === "End") { e.preventDefault(); glide(e.key === "Home" ? 0 : stops.at(-1)); return; }
    if (!dir) return; e.preventDefault(); if (anim) return; const i = nextStop(stops, scrollY, dir); if (i != null) glide(stops[i]);
  });
  // Sentuhan: halaman mengikuti jari, lalu mendarat di bagian berikutnya (atau kembali bila hanya bergeser sedikit).
  let tc = null;
  addEventListener("touchstart", (e) => {
    tc = null; if (!active() || e.touches.length > 1 || e.target.closest?.("input,.quick,.nav")) return;
    cancelAnimationFrame(anim); anim = 0; const p = e.touches[0]; tc = { x: p.clientX, y: p.clientY, y0: scrollY, last: p.clientY, t: performance.now(), v: 0, on: null };
  }, { passive: true });
  addEventListener("touchmove", (e) => {
    if (!tc) return; if (e.touches.length > 1 || !e.cancelable) { tc = null; return; }
    const p = e.touches[0], dy = p.clientY - tc.y, dx = p.clientX - tc.x;
    if (tc.on === null) { if (!dy && !dx) return; tc.on = Math.abs(dy) >= Math.abs(dx) && !(dy > 0 && tc.y0 <= 0); if (!tc.on) { tc = null; return; } }
    e.preventDefault(); const now = performance.now(), dt = Math.max(1, now - tc.t);
    tc.v = tc.v * 0.6 + ((p.clientY - tc.last) / dt) * 0.4; tc.last = p.clientY; tc.t = now;
    const up = nextStop(stops, tc.y0, 1), dn = nextStop(stops, tc.y0, -1);
    scrollTo(0, Math.max(dn == null ? 0 : stops[dn], Math.min(up == null ? stops.at(-1) : stops[up], tc.y0 - dy * 1.15)));
  }, { passive: false });
  const release = () => {
    if (!tc?.on) { tc = null; return; } const d = tc.last - tc.y, v = performance.now() - tc.t > 90 ? 0 : tc.v, y0 = tc.y0; tc = null;
    const dir = Math.abs(d) > 46 || Math.abs(v) > 0.3 ? -Math.sign(Math.abs(d) > 46 ? d : v) : 0, i = dir ? nextStop(stops, y0, dir) : nearest(y0);
    glide(stops[i ?? nearest(y0)], true);
  };
  addEventListener("touchend", release, { passive: true }); addEventListener("touchcancel", release, { passive: true });
  addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") return; if (anim) { cancelAnimationFrame(anim); anim = 0; } }, { passive: true });
}
function makeDots(main) {
  dots?.remove(); dots = null; if (!panels.length) return;
  dots = document.createElement("div"); dots.className = "dots"; dots.setAttribute("role", "group"); setAttr(dots, "aria-label", "Bagian halaman");
  panels.forEach((p, i) => { const b = document.createElement("button"); b.type = "button"; const n = p.dataset.name || ""; setAttr(b, "aria-label", n); const s = document.createElement("span"); s.textContent = n; b.append(s); b.addEventListener("click", () => goPanel(i)); dots.append(b); });
  main.append(dots);
}

export function initFx() {
  if (document.body.dataset.fx) return; document.body.dataset.fx = "1";
  const top = document.createElement("button"); top.id = "to-top"; top.type = "button"; setAttr(top, "title", "Kembali ke atas"); setAttr(top, "aria-label", "Kembali ke atas");
  top.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6"/></svg>';
  top.addEventListener("click", () => (panels.length ? glide(0) : scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" }))); document.body.append(top);
  let last = scrollY, tick = false;
  const update = () => {
    tick = false; const y = scrollY, dy = y - last;
    top.classList.toggle("show", y > (innerWidth < 960 ? 420 : 700)); document.body.classList.toggle("scrolled", y > 8); if (panels.length) paint();
    if (Math.abs(dy) > 6) { document.body.classList.toggle("nav-hide", dy > 0 && y > 140 && innerWidth < 960 && !panels.length); last = y; }
  };
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", layout); paging(); if (typeof ResizeObserver === "function") new ResizeObserver(() => panels.length && layout()).observe(document.getElementById("main"));
  addEventListener("hashchange", () => { last = 0; document.body.classList.remove("nav-hide"); });
  update();
}
