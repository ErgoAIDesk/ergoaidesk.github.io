// Shell aplikasi: router hash, navigasi utama, persetujuan privasi, tema, bahasa.
import { h, icon, modal, toast, retranslateDom, setAttr } from "./ui/dom.js";
import { t, tr, setLang, getLang, onLangChange, LANGS } from "./i18n/index.js";
import { changeLang } from "./i18n/switch.js";
import { getSettings, setSettings, getConsent, giveConsent } from "./store.js";
import { getAuth, isAuthed, isGuest, logout, showGate, restoreAuth, onAuthChange } from "./auth.js";
import { HomeView, HistoryView, EducationView, ProfileView, PrivacyView } from "./ui/pages.js";
import { AnalysisView } from "./ui/analysis-view.js";
import { ResultView } from "./ui/result-view.js";
import { SessionView } from "./ui/session-view.js";
import { AuthView } from "./ui/auth-view.js";
import { initFx, scan as scanFx } from "./ui/fx.js";

let pending = null, pendingSession = null, current = null;
const mainEl = document.getElementById("main");
const navEl = document.getElementById("nav");
const acctEl = document.getElementById("acct");
const guestEl = document.getElementById("guest-banner");
const langEl = document.getElementById("lang");
let titleSrc = "Ergo AI Desk";
const setTitle = (src) => { titleSrc = src; document.title = tr(src); };

function renderLangSwitch() {
  langEl.replaceChildren(...LANGS.map(([code, name]) => h("button", { type: "button", class: "lang-btn", lang: code, "aria-pressed": String(getLang() === code), title: name, onclick: () => changeLang(code) }, code.toUpperCase())));
  langEl.setAttribute("role", "group"); setAttr(langEl, "aria-label", "Pilih bahasa");
}

const NAV = [["#/", "nav.home", "home"], ["#/riwayat", "nav.history", "history"], ["#/analisis", "nav.analysis", "camera"], ["#/edukasi", "nav.education", "book"], ["#/profil", "nav.profile", "user"]];

export const app = {
  navigate: (hash) => { if (location.hash === hash) route(); else location.hash = hash; },
  setPending: (r) => { pending = r; },
  getPending: () => pending,
  setPendingSession: (s) => { pendingSession = s; },
  getPendingSession: () => pendingSession,
  clearPendingIfSaved: (id) => { if (pending?.id === id) pending = { ...pending }; },
  rerender: () => { renderShell(); route(); },
  applyTheme,
  ensureConsent
};

const sysDark = () => matchMedia("(prefers-color-scheme: dark)");
const effectiveTheme = () => { const th = getSettings().theme; return th === "system" ? (sysDark().matches ? "dark" : "light") : th; };
function applyTheme() {
  const eff = effectiveTheme();
  document.documentElement.dataset.theme = eff;      // selalu eksplisit; "ikuti perangkat" dihitung di effectiveTheme()
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", eff === "dark" ? "#0a2458" : "#ffffff");
  renderThemeBtn();
}
const SUN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a.7.7 0 0 0-.9-.9A9.8 9.8 0 1 0 21.4 15.5a.7.7 0 0 0-.9-.9Z"/></svg>';
function renderThemeBtn() {
  const btn = document.getElementById("themebtn"); if (!btn) return;
  const dark = effectiveTheme() === "dark";
  btn.dataset.mode = dark ? "dark" : "light";
  btn.innerHTML = `<span class="ti sun">${SUN}</span><span class="ti moon">${MOON}</span>`;
  const label = dark ? "Ganti ke mode terang (Alt+D)" : "Ganti ke mode gelap (Alt+D)";
  setAttr(btn, "aria-label", label); setAttr(btn, "title", label); btn.setAttribute("aria-pressed", String(dark));
}
export function toggleTheme() {
  const next = effectiveTheme() === "dark" ? "light" : "dark";
  const apply = () => { setSettings({ theme: next }); applyTheme(); if (location.hash.startsWith("#/profil")) route(); };
  const root = document.documentElement;
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {   // tema baru menyebar dari tombolnya
    const r = document.getElementById("themebtn").getBoundingClientRect(); root.style.setProperty("--tx", `${r.x + r.width / 2}px`); root.style.setProperty("--ty", `${r.y + r.height / 2}px`);
    root.classList.add("theme-vt"); document.startViewTransition(apply).finished.finally(() => root.classList.remove("theme-vt"));
  } else apply();
}

function ensureConsent() {
  if (getConsent()) return Promise.resolve(true);
  return new Promise((resolve) => {
    const cb = h("input", { type: "checkbox", id: "consent-cb", "data-autofocus": true });
    let done = false;
    const agree = h("button", { class: "btn primary", type: "button", disabled: true, onclick: () => { done = true; giveConsent(); close(); resolve(true); } }, t("btn.agree"));
    cb.addEventListener("change", () => { agree.disabled = !cb.checked; });
    const close = modal({ title: "Sebelum mulai: tujuan, privasi, dan batasan",
      onClose: () => { if (!done) { done = true; resolve(false); } },
      body: h("div", { class: "consent" },
        h("p", {}, h("strong", {}, "Tujuan. "), "Memperkirakan sudut tubuh dan posisi duduk Anda untuk skrining awal pengaturan workstation."),
        h("p", {}, h("strong", {}, "Privasi. "), t("privacy.short")),
        h("p", {}, h("strong", {}, "Batasan. "), t("disclaimer")),
        h("p", {}, h("a", { href: "#/privasi", target: "_blank", rel: "noopener" }, "Baca pemberitahuan privasi lengkap")),
        h("label", { class: "toggle" }, cb, h("span", {}, "Saya telah membaca pemberitahuan privasi dan setuju gambar saya diproses di perangkat ini untuk analisis."))),
      actions: [h("button", { class: "btn", type: "button", onclick: () => close() }, t("btn.cancel")), agree] });
  });
}

function renderAccount() {
  const a = getAuth(), gated = !isAuthed();
  document.body.dataset.gate = gated ? "1" : "";
  acctEl.replaceChildren();
  guestEl.replaceChildren(); guestEl.hidden = true;
  if (a.kind === "user") {
    acctEl.append(h("a", { class: "acct-chip", href: "#/profil", title: `Masuk sebagai ${a.email}` }, icon("user", 16), h("span", {}, a.email)),
      h("button", { class: "btn ghost sm out", type: "button", onclick: () => { logout(); } }, t("btn.logout")));
  } else if (a.kind === "guest") {
    acctEl.append(h("span", { class: "acct-chip guest" }, icon("user", 16), h("span", {}, "Tamu")),
      h("button", { class: "btn ghost sm", type: "button", onclick: () => { showGate(location.hash); } }, t("btn.login")));
    guestEl.hidden = false;
    guestEl.append(icon("info", 18), h("span", {}, "Mode tamu: data analisis hanya tersimpan sementara dan hilang saat tab/aplikasi ditutup. "),
      h("button", { class: "linklike", type: "button", onclick: () => { showGate(location.hash); } }, "Masuk untuk menyimpan"));
  }
}

const navInd = h("span", { class: "nav-ind", "aria-hidden": "true" });
/** Geser penanda aktif ke menu yang sedang dibuka. */
function moveInd() {
  const a = navEl.querySelector(".nav-item.active"); navInd.style.opacity = a ? "1" : "0"; if (!a) return;
  navInd.style.width = `${a.offsetWidth}px`; navInd.style.transform = `translateX(${a.offsetLeft}px)`;
}
addEventListener("resize", moveInd); document.fonts?.ready.then(() => moveInd());

function renderShell() {
  renderAccount();
  navEl.replaceChildren(...NAV.map(([href, key, ic]) => h("a", { href, class: "nav-item", "data-href": href }, icon(ic, 22), h("span", {}, t(key)))), navInd);
  document.getElementById("brand-tag").textContent = t("app.tagline");
}

const ROUTES = [
  [/^#\/?$|^$/, () => HomeView(app), "Beranda"],
  [/^#\/analisis$/, () => AnalysisView(app), "Analisis"],
  [/^#\/hasil\/([\w-]+)$/, (m) => ResultView(app, m[1]), "Hasil"],
  [/^#\/sesi\/([\w-]+)$/, (m) => SessionView(app, m[1]), "Sesi"],
  [/^#\/riwayat$/, () => HistoryView(app), "Riwayat"],
  [/^#\/edukasi$/, () => EducationView(app), "Edukasi"],
  [/^#\/profil$/, () => ProfileView(app), "Profil"],
  [/^#\/privasi$/, () => PrivacyView(app), "Privasi"]
];

function route() {
  current?.destroy?.(); current = null;
  document.getElementById("toast")?.classList.remove("show");
  const hash = location.hash || "#/";
  const hit = ROUTES.find(([re]) => re.test(hash));
  mainEl.replaceChildren();
  if (!isAuthed() && hash !== "#/privasi") {   // gerbang: wajib masuk atau memilih mode tamu
    current = AuthView(app); mainEl.append(current.el); setTitle("Masuk · Ergo AI Desk"); window.scrollTo(0, 0); return;
  }
  if (!hit) { mainEl.append(h("div", { class: "card empty" }, h("h1", {}, "Halaman tidak ditemukan"), h("a", { class: "btn primary", href: "#/" }, "Kembali ke beranda"))); setTitle("Tidak ditemukan · Ergo AI Desk"); return; }
  try {
    current = hit[1](hash.match(hit[0]));
    mainEl.append(current.el);
  } catch (e) {
    console.error(e);
    mainEl.append(h("div", { class: "card empty" }, h("h1", {}, "Terjadi kesalahan"), h("p", {}, "Halaman gagal ditampilkan. Muat ulang aplikasi."), h("pre", { class: "small" }, String(e.message))));
  }
  setTitle(`${hit[2]} · Ergo AI Desk`);
  const base = hash.startsWith("#/hasil") || hash.startsWith("#/sesi") ? "#/analisis" : hash === "" ? "#/" : hash;
  navEl.querySelectorAll(".nav-item").forEach((a) => { const on = a.dataset.href === base; a.classList.toggle("active", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  moveInd();
  window.scrollTo(0, 0);
  mainEl.focus({ preventScroll: true });
  scanFx(mainEl);
}

window.addEventListener("hashchange", route);
onAuthChange((st, reason) => {
  if (reason === "logout") { pending = null; pendingSession = null; location.hash = "#/"; }   // hasil di memori ikut dibuang saat keluar
  renderShell(); route();
});
window.addEventListener("error", (e) => console.error("Galat tak tertangani:", e.message));
restoreAuth();
setLang(getSettings().lang, { silent: true });
applyTheme();
renderLangSwitch();
setAttr(document.querySelector(".brand"), "aria-label", "Ergo AI Desk, ke beranda");
initFx();
document.getElementById("themebtn").addEventListener("click", toggleTheme);
{ // tombol pengaturan cepat: bahasa dan mode tampilan
  const b = document.getElementById("quickbtn"), p = document.getElementById("quickpanel"), box = document.getElementById("quick");
  const set = (on) => { p.hidden = !on; b.setAttribute("aria-expanded", String(on)); };
  setAttr(b, "aria-label", "Bahasa dan mode tampilan"); setAttr(b, "title", "Bahasa dan mode tampilan");
  b.addEventListener("click", () => set(p.hidden));
  document.addEventListener("click", (e) => { if (!p.hidden && !e.composedPath().includes(box)) set(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !p.hidden) { set(false); b.focus(); } });
}
sysDark().addEventListener?.("change", () => { if (getSettings().theme === "system") applyTheme(); });
addEventListener("keydown", (e) => { if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === "d" || e.key === "D" || e.code === "KeyD")) { e.preventDefault(); toggleTheme(); } });
renderShell();
route();
retranslateDom();
onLangChange(() => {
  renderLangSwitch(); renderThemeBtn();
  document.title = tr(titleSrc);
  retranslateDom(); moveInd();
  const hash = location.hash;
  if (isAuthed() && (hash.startsWith("#/hasil") || hash.startsWith("#/sesi") || hash.startsWith("#/profil"))) route();   // kanvas hasil digambar ulang
});

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost") && !location.search.includes("nosw")) {
  // Pembaruan otomatis: periksa versi baru saat aplikasi dibuka/kembali ke depan; bila service worker baru mengambil alih,
  // muat ulang sekali pada layar yang aman (bukan saat analisis/hasil sedang terbuka, agar pekerjaan tidak hilang).
  const hadController = !!navigator.serviceWorker.controller;
  let updateReady = false;
  const safeRoute = () => !/^#\/(analisis|hasil|sesi)/.test(location.hash);
  const applyUpdate = () => { if (updateReady && safeRoute()) location.reload(); };
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || updateReady) return;
    updateReady = true;
    if (safeRoute()) location.reload(); else toast("Versi baru siap. Akan dimuat saat Anda berpindah halaman.", "info");
  });
  window.addEventListener("hashchange", applyUpdate);
  navigator.serviceWorker.register("./sw.js").then((reg) => {
    const check = () => reg.update().catch(() => {});
    document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
    setInterval(check, 30 * 60 * 1000);
  }).catch(() => { /* PWA opsional */ });
}
