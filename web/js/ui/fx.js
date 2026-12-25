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
  if (!main) return;
  panels = [...main.querySelectorAll(".panel")]; layout();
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
/** Panel yang lebih tinggi dari layar baru menempel setelah bagian bawahnya terlihat, sehingga semua isinya sempat terbaca. */
function layout() {
  const H = head(), room = innerHeight - dock();
  for (const p of panels) p.style.top = `${Math.min(H, room - p.offsetHeight)}px`;
  paint();
}
function paint() {
  if (reduced()) return; const room = innerHeight - dock(), H = head();
  panels.forEach((p, i) => { const nx = panels[i + 1]; if (nx) p.style.setProperty("--k", Math.max(0, Math.min(1, 1 - (nx.getBoundingClientRect().top - H) / (room - H))).toFixed(3)); });
}

export function initFx() {
  if (document.body.dataset.fx) return; document.body.dataset.fx = "1";
  const top = document.createElement("button"); top.id = "to-top"; top.type = "button"; setAttr(top, "title", "Kembali ke atas"); setAttr(top, "aria-label", "Kembali ke atas");
  top.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6"/></svg>';
  top.addEventListener("click", () => scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" })); document.body.append(top);
  let last = scrollY, tick = false;
  const update = () => {
    tick = false; const y = scrollY, dy = y - last;
    top.classList.toggle("show", y > 700); document.body.classList.toggle("scrolled", y > 8); if (panels.length) paint();
    if (Math.abs(dy) > 6) { document.body.classList.toggle("nav-hide", dy > 0 && y > 140 && innerWidth < 960); last = y; }
  };
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", layout); if (typeof ResizeObserver === "function") new ResizeObserver(() => panels.length && layout()).observe(document.getElementById("main"));
  addEventListener("hashchange", () => { last = 0; document.body.classList.remove("nav-hide"); });
  update();
}
