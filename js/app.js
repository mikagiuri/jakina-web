"use strict";
/* ===== Arranque: navegación entre vistas, rutas por hash y tema =====
   Adaptado de lab_iesmdb (editables_lab_iesmdb/web/js/app.js): mismas funciones show(),
   VIEW_LOADERS y enrutado «#vista/argumento», y el mismo botón de tema (sistema → claro → oscuro).
   depende de: store.js y de los cargadores globales de las vistas (*view.js, cargados antes). */

const tabs = document.getElementById("tabs");
const views = [...document.querySelectorAll(".view")];
function activeViewId(){ const v = views.find(v => v.classList.contains("active")); return v ? v.id : null; }

/* el capítulo abierto se marca en la pestaña «Kapituluak» */
const ENTRY = { kapitulua: "kapituluak", ikasi: "kapituluak" };

function show(id){
  if (!document.getElementById(id)) return;
  views.forEach(v => v.classList.toggle("active", v.id === id));
  const entry = ENTRY[id] || id;
  tabs.querySelectorAll("button[data-view]").forEach(b =>
    b.setAttribute("aria-current", b.dataset.view === entry ? "true" : "false"));
  const cur = (location.hash || "").replace(/^#/, "").split("/")[0];
  if (cur !== id){ try { location.hash = id; } catch (e){} }
  window.scrollTo(0, 0);
  const h = document.getElementById(id).querySelector("h1");
  if (h){ h.setAttribute("tabindex", "-1"); try { h.focus({ preventScroll: true }); } catch (e){} }
}
tabs.addEventListener("click", e => {
  const b = e.target.closest("button[data-view]"); if (!b) return;
  show(b.dataset.view);
  const fn = window.VIEW_LOADERS[b.dataset.view];
  if (fn && typeof window[fn] === "function") window[fn]();
});

/* Registro vista → cargador (como en lab_iesmdb). */
window.VIEW_LOADERS = {
  hasiera: "loadHasiera", kapituluak: "loadKapituluak", kapitulua: "loadKapitulua",
  ariketak: "loadAriketak", txokoa: "loadTxokoa", glosarioa: "loadGlosarioa",   /* (dsh-2) + txokoa */
  ikasi: "loadIkasi"   /* (web-jakina-7) ikasteko bista */
};

function parseHash(){
  const raw = (location.hash || "").replace(/^#/, "");
  if (!raw) return { go: "hasiera", arg: null };
  const [go, ...rest] = raw.split("/");
  let arg = rest.length ? rest.join("/") : null;
  try { if (arg) arg = decodeURIComponent(arg); } catch (e){}
  return document.getElementById(go) && document.getElementById(go).classList.contains("view") ? { go, arg } : null;
}
function routeFromHash(){
  const r = parseHash();
  if (!r){ return; }                           // ancla interna (#a3, #contenido): no es una vista
  if (r.go !== activeViewId()) show(r.go);
  const fn = window.VIEW_LOADERS[r.go];
  if (fn && typeof window[fn] === "function"){
    try { window[fn](r.arg); } catch (e){ console.error(e); }
  }
}
window.addEventListener("hashchange", routeFromHash);
document.addEventListener("DOMContentLoaded", routeFromHash);

/* ----- tema: sistema → claro → oscuro, guardado (clave propia de JAKINA) ----- */
const themeBtn = document.getElementById("theme");
function applyTheme(t){
  if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
  else document.documentElement.removeAttribute("data-theme");
}
function themeIcon(t){ return t === "light" ? "☀" : t === "dark" ? "☾" : "◐"; }
let theme = store.get("jakina-theme", "system");
applyTheme(theme);
themeBtn.textContent = themeIcon(theme);
themeBtn.addEventListener("click", () => {
  theme = theme === "system" ? "light" : theme === "light" ? "dark" : "system";
  store.set("jakina-theme", theme);
  applyTheme(theme);
  themeBtn.textContent = themeIcon(theme);
});

/* ----- botón de lengua (EU | ES): misma vista y #hash en la otra versión; elección recordada ----- */
/* (19-10, dsh-4) La web vasca cuelga de la raíz y la castellana de es/. El enlace llega `hidden` en el HTML
   (nota de coordinación: ninguna publicación puede sacar un botón ES que dé 404) y aquí solo se revela si
   la otra lengua existe de verdad: en eu se sondea es/ y en es basta con mostrar el retorno a eu. El propio
   enlace se reconfigura según dónde estemos, así la copia que genera `eraiki` no necesita cambiar nada.
   La elección se guarda con "jakina-hizk" (store ya envuelve localStorage en try/catch) y una visita nueva
   va directa a la lengua elegida conservando el #hash. */
const hizk = document.getElementById("hizk");
const HIZK_A_ES = { href: "es/", text: "ES", lang: "es", title: "Versión en castellano" };
const HIZK_A_EU = { href: "../", text: "EU", lang: "eu", title: "Euskarazko bertsioa" };
const enEs = /\/es(\/|$)/.test(location.pathname.replace(/\\/g, "/"));
function hizkEzarri(hdest){
  hizk.setAttribute("href", hdest.href);
  hizk.setAttribute("hreflang", hdest.lang);
  hizk.setAttribute("lang", hdest.lang);
  hizk.setAttribute("title", hdest.title);
  hizk.setAttribute("aria-label", hdest.title);
  hizk.textContent = hdest.text;
  hizk.hidden = false;
  hizk.addEventListener("click", () => {
    store.set("jakina-hizk", hdest.lang);   // la elegida es la de destino
    hizk.href = hizk.getAttribute("href").split("#")[0] + location.hash;
  }, { once: false });
}
function hizkEsDago(){                       // sondeo barato, sin caché: 404 si aún no está construida
  return fetch("es/", { cache: "no-store" }).then(r => r.ok).catch(() => false);
}
if (hizk){
  if (enEs){ hizkEzarri(HIZK_A_EU); }
  else {
    hizkEsDago().then(bada => {
      if (!bada) return;
      hizkEzarri(HIZK_A_ES);
      /* si la última elección guardada es el castellano, ir allí conservando el #hash */
      if (store.get("jakina-hizk", null) === "es") location.replace("es/" + location.hash);
    });
  }
}
/* en la copia ES la elección «euskera» siempre puede atenderse: la vasca cuelga de la raíz */
if (enEs && store.get("jakina-hizk", null) === "eu") location.replace("../" + location.hash);

/* ----- (UX 2026-10-20) barra de progreso de lectura (fija, no desplaza) + botón «Goraino» ----- */
(function(){
  var prog = document.createElement("div"); prog.id = "irakur-prog"; prog.setAttribute("aria-hidden", "true");
  document.body.insertBefore(prog, document.body.firstChild);
  var up = document.createElement("button"); up.id = "goraino"; up.type = "button";
  up.setAttribute("aria-label", "Goraino"); up.title = "Goraino"; up.textContent = "↑"; up.hidden = true;
  up.addEventListener("click", function(){ window.scrollTo({ top: 0, behavior: "smooth" }); });
  document.body.appendChild(up);
  var tick = false;
  function upd(){
    tick = false;
    var d = document.documentElement, max = Math.max(1, d.scrollHeight - d.clientHeight), y = d.scrollTop || document.body.scrollTop;
    prog.style.width = (100 * y / max) + "%";
    up.hidden = y < 600;
  }
  addEventListener("scroll", function(){ if (!tick){ tick = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener("resize", upd, { passive: true }); upd();
})();

/* utilidades comunes de las vistas */
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }
window.esc = esc;

/* ----- móvil: párrafos de la lectura con una fórmula más ancha que la pantalla -----
   Se marcan con .j-zabal (jakina.css) para que se desplacen por dentro en vez de ensanchar la página.
   Solo actúa en pantallas estrechas y solo sobre lo que de verdad se sale. */
(function(){
  const kap = document.getElementById("kapitulua");
  if (!kap || !window.MutationObserver) return;
  let t = 0;
  const neurtu = () => {
    if (window.innerWidth > 700) return;
    const W = document.documentElement.clientWidth;
    kap.querySelectorAll("math:not([display='block'])").forEach(m => {
      if (m.getBoundingClientRect().right <= W + 1) return;
      const b = m.closest("p,li,dd,td,figcaption,.j-oharra");
      if (b && !b.classList.contains("j-zabal")) b.classList.add("j-zabal");
    });
  };
  const gero = () => { clearTimeout(t); t = setTimeout(neurtu, 250); };
  new MutationObserver(gero).observe(kap, { childList: true, subtree: true });
  window.addEventListener("resize", gero);
})();

/* ----- (2026-12-09) Barne-iturriak: datuetan daude, baina ikasleak ez ditu ikusten -----
   Egilearen erabakia: iturburu-fitxategien aipamenak (<code>koadernoa_…_p056.typ</code>, ITURRIA kutxetako
   fitxategi-izenak, «Iturburua» oina) GUK iturriak egiaztatzeko daude; ez dira kentzen, ezkutatu baizik.
   Ikusteko: helbideari ?barne=1 gehitu (fitxa itxi arte irauten du); ?barne=0-k berriz ezkutatzen ditu. */
(function(){
  let ikusi = false;
  try {
    const m = /[?&]barne=([01])/.exec(location.search);
    if (m) sessionStorage.setItem("jakina-barne", m[1]);
    ikusi = sessionStorage.getItem("jakina-barne") === "1";
  } catch (e){ ikusi = /[?&]barne=1/.test(location.search); }
  if (ikusi) document.documentElement.classList.add("barne-ikusi");
  // (2026-12-09, egilearen agindua: «ocúltalos también») fitxategiez gain, koaderno- eta eskaner-identifikadoreak:
  //  · fitxategiak eta barne-bideak: koadernoa_…_p056.typ, metodoak/ebazpenak/…, output/review, kalkulua/38
  //  · eskaneatutako orrien kodeak: LANDETA1_0048, METMATCG01_0123, CALCULO1_ENE13_005, #CAxp12, C12p34
  //  · koaderno-izen teknikoak: koadernoa_…_mk, teoria_manuscrita, algebra_lineal_avanzada, edf_eus…
  const FITX_RE = [
    /^[\w\/.\-…]+\.(?:typ|tex)$/,
    /^[A-Za-z][\w.\-]{5,}(?:\/[\w.\-–]+)+$/,
    /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*_\d+[a-z]?$/,
    /^#?C[A-Za-z0-9]{1,4}p\d+(?:-p?\d+)?$/,
    /^(?:koadernoa|teoria|algebra|ocw|edf|fismo|materialak|fullmekanika|a\d+)(?:_[A-Za-z0-9]+)*$|^_mk$/
  ];
  const FITX = { test: s => FITX_RE.some(r => r.test(s)) };
  // ITURRIA kutxetako «proiektua»: koadernoen barne-izenak (liburuen izenburuak, ordea, agerian geratzen dira)
  const KOADERNO = /^(?:CG-\d+\b|[Cc]\d*[A-Za-z]*met\w*$|CAx\b|diario\b|cuaderno\b|[a-z0-9]+(?:_[A-Za-z0-9]+)+$)/;
  const TARTEKOA = /^[\s,]*(?:eta|y)?[\s,]*$/;
  const bildu = (testuNodoa, hasi, buka) => {            // testu-nodo baten zati bat <span class="j-barne"> batean
    if (hasi >= buka) return;
    const z = testuNodoa.splitText(hasi); z.splitText(buka - hasi);
    const s = document.createElement("span"); s.className = "j-barne"; z.replaceWith(s); s.appendChild(z);
  };
  const ezkutua = n => n && n.nodeType === 1 && n.classList.contains("j-barne");
  function barnekoak(root){
    // (2026-12-10, egilearen agindua: «ocúltalo como los códigos internos») ITURRIA eta ITZULGAI kutxak OSORIK ezkutuan:
    // xehetasunak jatorrizko ikastaroaren egilearen izena eta urtea erakusten zituen (hirugarren baten izena web publikoan).
    // Datuetan jarraitzen dute; ?barne=1ekin ikusten dira. Fitxetan kopiatuta daudenak ere bai.
    (root || document).querySelectorAll(".j-iturria:not(.j-barne), .j-itzulgai:not(.j-barne)").forEach(k => k.classList.add("j-barne"));
    (root || document).querySelectorAll("code:not(.j-barne):not(.j-kodea)").forEach(c => {
      const iturriKutxa = c.parentNode.classList && (c.parentNode.classList.contains("j-iturria") || c.parentNode.classList.contains("j-itzulgai"));
      if (!(FITX.test(c.textContent.trim()) || (iturriKutxa && KOADERNO.test(c.textContent.trim())))) return;
      c.classList.add("j-barne");
      const kutxa = c.parentNode;
      if (kutxa.classList && (kutxa.classList.contains("j-iturria") || kutxa.classList.contains("j-itzulgai"))){
        // ITURRIA kutxa: fitxategi-izena beste ezer ez badu, kutxa osoa; bestela « — » bereizlea bakarrik
        const ondoren = c.nextSibling;
        if (ondoren && ondoren.nodeType === 3 && /^\s*—\s*\S/.test(ondoren.data)) bildu(ondoren, 0, ondoren.data.indexOf("—") + 2);
        else kutxa.classList.add("j-barne");
        return;
      }
      if (kutxa.tagName === "P" && kutxa.childNodes.length === 1){                                           // <p><code>F</code></p>
        kutxa.classList.add("j-barne");
        // «… Ikus</p><p>F</p><p>.»: aurreko paragrafoaren «Ikus» eta hurrengoaren puntu soltea ere bai
        const au = kutxa.previousElementSibling, hu = kutxa.nextElementSibling;
        const azkena = au && au.lastChild && au.lastChild.nodeType === 3 ? au.lastChild : null;
        const lehena = hu && hu.firstChild && hu.firstChild.nodeType === 3 ? hu.firstChild : null;
        let mm;
        if (azkena && (mm = /\s*(?:Ikus|Véase)\s*$/.exec(azkena.data))) bildu(azkena, mm.index, azkena.data.length);
        if (lehena && (mm = /^\s*\.\s*/.exec(lehena.data))) bildu(lehena, 0, mm[0].length);
        return;
      }
      // «(F)», «(F, F eta F)»: parentesi osoa
      let e = c.previousSibling, d = c.nextSibling;
      while (e && ((e.nodeType === 3 && TARTEKOA.test(e.data)) || ezkutua(e) || (e.nodeType === 1 && e.tagName === "CODE" && FITX.test(e.textContent.trim())))) e = e.previousSibling;
      while (d && ((d.nodeType === 3 && TARTEKOA.test(d.data)) || ezkutua(d) || (d.nodeType === 1 && d.tagName === "CODE" && FITX.test(d.textContent.trim())))) d = d.nextSibling;
      if (e && d && e.nodeType === 3 && d.nodeType === 3 && /\s*\(\s*$/.test(e.data) && /^\s*\)/.test(d.data)){
        for (let n = e.nextSibling; n && n !== d; n = n.nextSibling) if (n.nodeType === 3 && n.data.trim()) { const s = document.createElement("span"); s.className = "j-barne"; n.replaceWith(s); s.appendChild(n); n = s; }
        bildu(d, 0, d.data.indexOf(")") + 1);
        bildu(e, e.data.search(/\s*\(\s*$/), e.data.length);
        return;
      }
      const a = c.previousSibling, b = c.nextSibling;
      const at = a && a.nodeType === 3 ? a.data : "", bt = b && b.nodeType === 3 ? b.data : "";
      let m;
      if ((m = /\s*(?:Ikus|Véase)\s*$/.exec(at)) && /^\s*\./.test(bt)){ bildu(b, 0, bt.indexOf(".") + 1); bildu(a, m.index, at.length); if (/[.!?]\s*$/.test(at.slice(0, m.index)) === false) {} return; }
      if (/\(\s*$/.test(at) && (m = /^\s*[,;]\s*/.exec(bt))){ bildu(b, 0, m[0].length); return; }           // «(F, 58-59 orriak; …» → «(58-59 orriak; …»
      if ((m = /^-(?:eko|ko|e?n|k)\b\s*/.exec(bt))){ bildu(b, 0, m[0].length); return; }                  // «(F-eko 105. ariketa»
      if ((m = /\s+de\s*$/.exec(at))){ bildu(a, m.index, at.length); return; }                             // «(ejercicio 105 de F)»
      if ((m = /,\s*$/.exec(at)) && /^\s*[);.]/.test(bt)){ bildu(a, m.index, at.length); return; }         // «(59. orria, F)»
      if (/:\s*$/.test(at) && (m = /^\s*,\s*/.exec(bt))){ bildu(b, 0, m[0].length); return; }             // «Osagarri ebatzia: F, 2014ko…»
    });
  }
  window.jakinaBarnekoak = barnekoak;
  if (window.MutationObserver){
    let t = 0;
    new MutationObserver(() => { if (!t) t = setTimeout(() => { t = 0; barnekoak(document); }, 60); }).observe(document.body, { childList: true, subtree: true });
  }
  document.addEventListener("DOMContentLoaded", () => barnekoak(document));
})();

/* ----- (2026-12-10) Irudi tematikoak: Typst-en SVGak orrian txertatuta, gaiaren koloreekin -----
   Lehen irudi bakoitza <img> zen, kutxa zuri batean, liburuko kolore finkoekin (gaueko moduan, orban zuri bat).
   Orain SVGa deskargatu eta orrian bertan txertatzen da (inline), koloreak ordezkatuta:
     beltza/tinta → testuaren kolorea (currentColor); grisak → testuaren kolore leundua; zuria → orriaren hondoa;
     liburuko paleta (urdina, gorria, berdea, laranja) → --fg-* aldagaiak (argian liburukoak, gauez argiagoak);
     paletaren tonu argiak → kolore beraren nahasketa hondoarekin.
   Datuak eta SVG fitxategiak EZ dira aldatzen; zerbaitek huts egiten badu, <img> geratzen da lehen bezala.
   Argazkiak dituzten SVGak (<image>) ez dira ukitzen. */
(function(){
  const PALETA = { urdina: [0x1a,0x4f,0x8a], gorria: [0xb3,0x36,0x2a], berdea: [0x2e,0x7d,0x32], laranja: [0xc9,0x6f,0x0a] };
  const katxea = {};
  function kolorea(hex){
    const m = /^#([0-9a-f]{6})$/i.exec(hex); if (!m) return null;
    const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    if (max <= 0x30 || m[1].toLowerCase() === "1d2733") return "currentColor";                 // beltza eta «tinta»
    if (min >= 0xfa) return "var(--bg)";                                                      // zuria
    if (max - min <= 6){                                                                      // grisak
      const p = Math.round((255 - r) / 255 * 100);
      return "color-mix(in srgb, currentColor " + Math.max(12, Math.min(100, Math.round(p * 1.25))) + "%, transparent)";
    }
    for (const iz in PALETA){
      const P = PALETA[iz];
      if (Math.abs(r - P[0]) <= 2 && Math.abs(g - P[1]) <= 2 && Math.abs(b - P[2]) <= 2) return "var(--fg-" + iz + ")";
      // tonu argia: c = P + (255 − P)·t
      const ts = [r, g, b].map((c, i) => (c - P[i]) / (255 - P[i]));
      const t = (ts[0] + ts[1] + ts[2]) / 3;
      if (t > 0.05 && t < 0.97 && ts.every(x => Math.abs(x - t) < 0.05))
        return "color-mix(in srgb, var(--fg-" + iz + ") " + Math.round((1 - t) * 100) + "%, var(--bg))";
    }
    return null;                                                                              // beste edozein: bere horretan
  }
  function egokitu(svg){
    if (/<image\b|<script\b|<foreignObject\b/i.test(svg)) return null;
    return svg.replace(/\b(fill|stroke)="(#[0-9a-fA-F]{6})"/g, (osoa, at, hex) => { const k = kolorea(hex); return k ? at + '="' + k + '"' : osoa; });
  }
  function kargatu(src){
    if (!katxea[src]) katxea[src] = fetch(src).then(r => r.ok ? r.text() : Promise.reject(new Error(r.status))).then(egokitu);
    return katxea[src];
  }
  function txertatu(img){
    if (img.dataset.fg) return; img.dataset.fg = "1";
    const src = img.getAttribute("src");
    kargatu(src).then(testua => {
      if (!testua || !img.isConnected) return;
      const d = document.createElement("div"); d.innerHTML = testua;
      const svg = d.querySelector("svg"); if (!svg) return;
      const w = parseFloat(svg.getAttribute("width")), h = parseFloat(svg.getAttribute("height"));
      svg.removeAttribute("width"); svg.removeAttribute("height");
      svg.setAttribute("role", "img"); svg.setAttribute("aria-label", img.getAttribute("alt") || "Irudia");
      if (img.classList.contains("formula")){
        svg.setAttribute("class", "fg-formula" + (img.classList.contains("formula-d") ? " fg-formula-d" : ""));
        svg.setAttribute("style", img.getAttribute("style") || "");
      } else {
        // irudia: lehengo zabalera × 1,25, barruko letra testuaren neurrira hurbiltzeko (inoiz ez zutabea baino zabalago)
        const zab = parseFloat(img.getAttribute("width")) || (img.style.width ? parseFloat(img.style.width) : 0) || (w ? w * 4 / 3 : 0);
        svg.setAttribute("class", "fg-irudia" + (img.classList.contains("irudi-l") ? " fg-irudi-l" : ""));
        if (zab) svg.style.width = Math.round(zab * 1.25) + "px";
        if (w && h) svg.style.aspectRatio = w + " / " + h;
      }
      img.replaceWith(svg);
    }).catch(() => {});                                                                       // huts eginez gero, <img> bere horretan
  }
  // Zein irudi dauden pantailatik gertu: getBoundingClientRect bidez (IntersectionObserver-ek ez du balio hemen:
  // taula eta sareta barruko irudiak, overflow:auto duten edukiontzietan, ez ditu «ikusten» begi-bistan egon arren).
  function gertukoak(){
    const H = window.innerHeight || 800;
    document.querySelectorAll('img[src*="media/irudiak/"]:not([data-fg]), img[src*="media/formulak/"]:not([data-fg])').forEach(img => {
      if (!img.offsetParent) return;                                    // bista ezkutuan dagoena, ez
      const r = img.getBoundingClientRect();
      if (r.bottom > -800 && r.top < H + 800) txertatu(img);
    });
  }
  function irudiak(){
    if (!window.fetch || !window.CSS || !CSS.supports || !CSS.supports("color", "color-mix(in srgb, red 50%, blue)")) return;
    gertukoak();
  }
  let korrituz = 0;
  window.addEventListener("scroll", () => { if (!korrituz) korrituz = setTimeout(() => { korrituz = 0; irudiak(); }, 120); }, { passive: true, capture: true });
  window.addEventListener("resize", () => irudiak());
  window.jakinaIrudiak = irudiak;
  if (window.MutationObserver){
    let t = 0;
    // (atzerapen finkoa, ez «azken aldaketatik»: beste zerbaitek DOMa etengabe ukitzen badu ere exekutatzen da)
    new MutationObserver(() => { if (!t) t = setTimeout(() => { t = 0; irudiak(document); }, 80); }).observe(document.body, { childList: true, subtree: true });
  }
  document.addEventListener("DOMContentLoaded", () => irudiak(document));
})();
