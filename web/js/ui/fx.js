// Efek seperlunya: menu bawah menyingkir saat menggulir (ponsel), tombol kembali ke atas, dan konfeti kecil bila semua aspek sesuai.
import { setAttr } from "./dom.js";
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Dipanggil setelah setiap halaman dirender. */
export function scan(main) {
  const st = main?.querySelector(".stats"); if (!st) return;
  const n = (k) => Number(st.querySelector(`.st-${k} .stat-n`)?.textContent ?? 0);
  if (n("sesuai") > 0 && n("perlu_diperhatikan") === 0 && n("belum_dapat_dinilai") === 0) setTimeout(confetti, 450);
}
/* ---------- konfeti (kanvas sekali pakai) ---------- */
export function confetti() {
  if (reduced() || document.getElementById("confetti")) return;
  const cv = document.createElement("canvas"); cv.id = "confetti"; cv.setAttribute("aria-hidden", "true");
  const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60";
  document.body.append(cv); const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
  const cols = ["#8fc1e3", "#3b74a8", "#f4a988", "#f8dc9a", "#8cc3a3"];
  const ps = Array.from({ length: 90 }, () => ({ x: W / 2 + (Math.random() - .5) * 120, y: H * .32, vx: (Math.random() - .5) * 12, vy: -Math.random() * 11 - 3, w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[(Math.random() * cols.length) | 0] }));
  let t0 = 0;
  const frame = (t) => {
    t0 ||= t; const k = (t - t0) / 2200; ctx.clearRect(0, 0, W, H);
    for (const p of ps) { p.vy += .32; p.vx *= .992; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k * k); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore(); }
    if (k < 1) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
}

export function initFx() {
  if (document.body.dataset.fx) return; document.body.dataset.fx = "1";
  const top = document.createElement("button"); top.id = "to-top"; top.type = "button"; setAttr(top, "title", "Kembali ke atas"); setAttr(top, "aria-label", "Kembali ke atas");
  top.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6"/></svg>';
  top.addEventListener("click", () => scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" })); document.body.append(top);
  let last = scrollY, tick = false;
  const update = () => {
    tick = false; const y = scrollY, dy = y - last;
    top.classList.toggle("show", y > 700); document.body.classList.toggle("scrolled", y > 8);
    if (Math.abs(dy) > 6) { document.body.classList.toggle("nav-hide", dy > 0 && y > 140 && innerWidth < 960); last = y; }
  };
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("hashchange", () => { last = 0; document.body.classList.remove("nav-hide"); });
  update();
}
