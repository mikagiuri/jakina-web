"use strict";
/* ===== Kapitulua: un capítulo abierto, con su índice a la izquierda =====
   Patrón de theoryview.js de lab_iesmdb (.theory-layout: .toc + .theory, cabecera con .kick + h1).
   Los datos de cada capítulo van en su propio fichero (datos_kapituluak_<gakoa>.js) y se cargan
   al abrirlo: hay capítulos de varios MB y la portada no debe pagarlos.
   depende de: datos_katalogoa.js; js/datos_kapituluak_<gakoa>.js (bajo demanda) */

window.KAPITULUAK = window.KAPITULUAK || {};
const kapKargak = {};

function kapKargatu(g){
  if (KAPITULUAK[g]) return Promise.resolve(KAPITULUAK[g]);
  if (!kapKargak[g]) kapKargak[g] = new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = "js/datos_kapituluak_" + g + ".js";
    s.onload = () => {
      const k = KAPITULUAK[g]; if (!k) return ko(new Error("faltan los datos: " + g));
      // (10-12) atal «barneak» (iturrien erregistroa): ikasleari ezkutatuta, ?barne=1ekin agerian
      if (k.atalak && !document.documentElement.classList.contains("barne-ikusi")) k.atalak = k.atalak.filter(a => !a.barne);
      ok(k);
    };
    s.onerror = () => ko(new Error("no se ha podido cargar: " + s.src));
    document.head.appendChild(s);
  });
  return kapKargak[g];
}

/* bloques del motor de JAKINA → HTML */
function blokeaHtml(b, k){
  const azpi = bs => (bs || []).map(x => blokeaHtml(x, k)).join("");
  switch (b.mota){
    case "testua": return "<p>" + b.html + "</p>";
    case "izenburua": return "<h3>" + b.testua + "</h3>";
    case "azpititulua": return '<h4 class="j-azpititulua">' + b.testua + "</h4>";
    case "zerrenda": { if (b.etiketak) return '<ul class="j-etiketatua">' + b.elementuak.map((e, i) =>
      '<li><span class="j-marka">' + esc(b.etiketak[i] || "") + '</span><span class="j-elte">' + e + "</span></li>").join("") + "</ul>";
      const t = b.ordenatua ? "ol" : "ul"; return "<" + t + ">" + b.elementuak.map(e => "<li>" + e + "</li>").join("") + "</" + t + ">"; }
    case "oharra": case "abisua":
      return '<div class="j-' + b.mota + (b.barne ? " j-barne" : "") + '"><span class="j-et">' + esc(b.titulua) + '.</span> ' + azpi(b.blokeak).replace(/^<p>|<\/p>$/g, "") + "</div>";
    case "iturria":
      return '<div class="j-erreg j-iturria"><span class="j-et">FUENTE</span><code>' + esc(b.proiektua) + "</code>" +
        (b.xehetasuna ? " — " + esc(b.xehetasuna) : "") + '<span class="j-hizk">[' + esc((b.hizkuntza || "").toUpperCase()) + "]</span></div>";
    case "itzulgai":
      return '<div class="j-erreg j-itzulgai"><span class="j-et">POR TRADUCIR ' + esc((b.jatorria || "").toUpperCase()) + " → EU</span><code>" +
        esc(b.proiektua) + "</code>" + (b.orrialdeak ? " (" + esc(b.orrialdeak) + " pág.)" : "") + "</div>";
    case "hutsunea":
      return '<div class="j-erreg j-hutsunea"><span class="j-et">HUECO</span> <strong>' + esc(b.izenburua) + "</strong>" + azpi(b.blokeak) + "</div>";
    case "fitch":    // (jakina, 10-12) demostración de Fitch con texto real: número | barras + fórmula | justificación
      return '<div class="fitch">' + (b.lerroak || []).map(l =>
        '<span class="fi-n">' + esc(l.n) + '</span><span class="fi-c" style="--m:' + ((l.maila | 0) + 1) + '"><span class="fi-f' +
        (l.hip ? " fi-as" : "") + '">' + l.f + '</span></span><span class="fi-r">' + (l.testua || "") + "</span>").join("") + "</div>";
    case "irudia": {
      // (UX 2026-10-20) figura temática incrustada (b.berria: SVG geometría + etiquetas HTML/MathML, currentColor);
      // si no existe, fallback a la imagen SVG de Typst (sin regresión). La emite el conversor (web-jakina-claude).
      const oina = b.oina ? "<figcaption>" + b.oina + "</figcaption>" : "";
      if (b.berria) return '<figure class="j-irudia j-irudia-berria">' + b.berria + oina + "</figure>";
      return '<figure class="j-irudia"><img src="' + esc(b.src) + '" alt="' + esc((b.oina || "").replace(/<[^>]+>/g, "") || "Figura") + '"' +
        (b.zabalera ? ' width="' + b.zabalera + '"' : "") + ' loading="lazy">' + oina + "</figure>";
    }
    case "ingurunea":
      return '<div class="j-ing j-k-' + b.kolorea + (b.etzana ? " j-etzana" : "") + '"><span class="j-et">' + esc(b.izena) + "</span>" +
        (b.titulua ? ' <strong class="j-ing-tit">(' + b.titulua + ")</strong>" : "") + azpi(b.blokeak) + "</div>";
    case "frogapena":
      return '<div class="j-frog"><em class="j-et-frog">Demostración.</em> ' + azpi(b.blokeak) + '<span class="j-qed" aria-hidden="true">∎</span></div>';
    case "ebazpena":
      return '<details class="j-ebaz"><summary>Solución</summary>' + azpi(b.blokeak) + "</details>";
    case "ariketa": case "problema":
      return '<div class="j-ariketa"><span class="j-et">' + (b.mota === "ariketa" ? "Ejercicio" : "Problema") + "</span>" +
        (b.izena ? " <strong>" + b.izena + "</strong>" : "") + (b.izar ? ' <span class="j-izar">' + "★".repeat(b.izar) + "</span>" : "") +
        azpi(b.blokeak) + (b.ebazpena ? '<details class="j-ebaz"><summary>Solución</summary>' + azpi(b.ebazpena) + "</details>" : "") + "</div>";
    case "kutxa":
      return '<div class="j-kutxa j-k-' + b.kolorea + '">' + (b.titulua ? '<div class="j-kutxa-tit">' + b.titulua + "</div>" : "") + azpi(b.blokeak) + "</div>";
    case "helburuak": case "aurrebaldintzak":
      return '<div class="j-zerr-kutxa j-' + b.mota + '"><div class="j-et">' + (b.mota === "helburuak" ? "OBJETIVOS DE APRENDIZAJE" : "REQUISITOS PREVIOS") +
        "</div><ul>" + b.elementuak.map(e => "<li>" + e + "</li>").join("") + "</ul></div>";
    case "modulua":
      return '<div class="j-modulua"><span class="j-mod-kodea">' + esc(b.kodea) + "</span> " + b.izenburua + (b.maila ? ' <span class="j-mod-maila">' + esc(b.maila) + "</span>" : "") + "</div>";
    case "atala":
      return '<div class="j-atala"><div class="j-et">SECCIÓN</div><div class="j-atala-tit">' + b.izenburua + "</div>" + azpi(b.deskribapena) +
        (b.edukia.length ? "<ul>" + b.edukia.map(e => "<li>" + e + "</li>").join("") + "</ul>" : "") + "</div>";
    case "etiketa":
      return '<div class="j-etiketa"><strong class="j-et">' + b.etiketa + "</strong> " + azpi(b.blokeak) + "</div>";
    case "gai-kutxa":
      return '<div class="j-gai j-k-' + esc(b.kolorea) + '"><div class="j-gai-tit">' + esc(b.izenburua) + "</div>" + azpi(b.blokeak) + "</div>";
    case "sarea":
      return '<div class="j-sarea" style="grid-template-columns:' + esc(b.zutabeak) + '">' +
        (b.zelulak || []).map(z => {
          const zel = Array.isArray(z) ? { blokeak: z } : z;
          const estilo = (zel.zutabeak > 1 ? "grid-column:span " + zel.zutabeak + ";" : "") +
            (zel.errenkadak > 1 ? "grid-row:span " + zel.errenkadak + ";" : "");
          return '<div class="j-gelaxka"' + (estilo ? ' style="' + estilo + '"' : "") + ">" + azpi(zel.blokeak || []) + "</div>";
        }).join("") + "</div>";
    case "pila":
      return '<div class="j-pila">' + (b.lerroak || []).map(l => '<div class="j-pila-lerro">' + azpi(l) + "</div>").join("") + "</div>";
    case "bihur":
      return '<div class="j-bihur">' + azpi(b.a) + '<div class="j-bihur-erdia"><span class="j-bihur-lab">' + (b.lab || "") +
        '</span> <span class="j-gezia">' + (b.bidi ? "↔" : "→") + "</span></div>" + azpi(b.b) + "</div>";
    case "gezi":
      return '<div class="j-gezi' + (b.bertikala ? " j-gezi-bert" : "") + '"><span class="j-gezia">↓</span>' +
        '<span class="j-gezi-ops">' + b.elementuak.map(e => '<span class="j-gezi-op">' + e + "</span>").join("") + "</span></div>";
    case "sistemak":
      return '<div class="j-sistemak">' + b.elementuak.map(e =>
        '<div class="j-sis">' + (e.et ? '<strong class="j-sis-et">' + esc(e.et) + ")</strong>" : "") +
        '<div class="j-sis-edu">' + azpi(e.blokeak) + "</div></div>").join("") + "</div>";
    case "problema-gaia":
      return '<div class="j-gaia">' + b.testua + "</div>";
    case "taula-kutxa":
      return '<figure class="j-taula-kutxa">' + azpi(b.blokeak) + (b.oina ? "<figcaption>" + b.oina + "</figcaption>" : "") + "</figure>";
    case "taula":
      return '<div class="j-taula"><table>' + (b.goiburua.length ? "<thead><tr>" + b.goiburua.map(c => "<th>" + c + "</th>").join("") + "</tr></thead>" : "") +
        "<tbody>" + b.lerroak.map(r => "<tr>" + r.map(c => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
    case "zentratua": return '<div style="text-align:center">' + azpi(b.blokeak) + "</div>";
    default: return '<p class="j-ezezaguna">[' + esc(b.mota) + (b.izena ? " #" + esc(b.izena) : "") + ": bihurtzeke]</p>";
  }
}

function formulakJarri(body, k){
  body.querySelectorAll(".formula[data-f]").forEach(s => { const svg = k.formulak && k.formulak[s.dataset.f]; if (svg) s.innerHTML = svg; });
}

function loadKapitulua(g){
  const body = document.getElementById("kapbody"), toc = document.getElementById("kaptoc");
  if (!g){ const lehena = Object.keys(KATALOGOA).find(x => KATALOGOA[x].eskuragarri); if (!lehena) return; g = lehena; }
  const [gakoa, atala] = g.split("/");
  if (!KATALOGOA[gakoa] || !KATALOGOA[gakoa].eskuragarri){
    body.innerHTML = '<p class="hutsik">Este capítulo aún no está en la web.</p>'; toc.innerHTML = ""; return;
  }
  if (body.dataset.gakoa === gakoa && KAPITULUAK[gakoa]){ kapOrriaErakutsi(gakoa, KAPITULUAK[gakoa], atala || null); return; }
  // (UX 2026-10-20) kargatzeko eskeletoa: goiburua (katalogotik) jada margotuta, edukirik ez desplazatzeko
  const kat0 = KATALOGOA[gakoa];
  const goibHtml = '<div class="theory-head"><span class="kick" style="color:var(--accent)">' +
    esc(kat0.aroa ? kat0.aroa + ". etapa · " + kat0.maila : (kat0.azpititulua || "")) + '</span><h1>' + esc(kat0.azala) + '</h1></div>';
  body.innerHTML = goibHtml +
    '<div class="kap-eskeleto" aria-hidden="true"><span class="sk sk-l"></span><span class="sk sk-m"></span><span class="sk sk-l"></span><span class="sk sk-s"></span></div>' +
    '<p class="hutsik kap-kargatzen">Cargando…</p>';
  kapKargatu(gakoa).then(k => {
    body.dataset.gakoa = gakoa;
    kapOrriaErakutsi(gakoa, k, atala || null);
  }).catch(e => {
    console.error(e);
    // (UX 2026-10-20) errore atsegina: goiburua + «Saiatu berriz»
    body.innerHTML = goibHtml + '<p class="kap-errore">No se ha podido cargar el capítulo. ' +
      '<button type="button" class="kap-saiatu">Intentar de nuevo</button></p>';
    const btn = body.querySelector(".kap-saiatu");
    if (btn) btn.addEventListener("click", () => { delete body.dataset.gakoa; loadKapitulua(g); });
  });
}
/* ===== Orrikatzea (2026-12-09): kapitulu bat ez da orri bakar amaigabea =====
   Kapitulua ORRITAN banatzen da, datuak ukitu gabe (bistan bakarrik):
   · 1. mailako izenburu bakoitzak orri berria hasten du;
   · barruan, atal txikiak elkartu egiten dira orriak ORRI_TAMAINA karaktere inguru (4.500; hasieran 9.000 ziren, irakasleak erdira jaisteko eskatu zuen) izan arte;
   · atal bakar bat handiegia bada, bere blokeen artean zatitzen da («(2/3)»).
   Lehen orria aurkibidea da (sarrera + orrien zerrenda). Helbideak: #kapitulua/<gakoa> (aurkibidea),
   #kapitulua/<gakoa>/orria-N eta, lehen bezala, #kapitulua/<gakoa>/<atalaren id> (atal hori duen orria irekitzen du). */
const ORRI_TAMAINA = 4500;
function kapTamaina(x){
  return JSON.stringify(x).replace(/<math[\s\S]*?<\/math>/g, "MMMMMM").replace(/<[^>]+>/g, "").length;
}
function kapOrriak(k){
  if (k._orriak) return k._orriak;
  const tam = k.atalak.map(a => kapTamaina(a.blokeak));
  const osoa = tam.reduce((s, x) => s + x, 0);
  const orriak = [];
  if (osoa <= ORRI_TAMAINA * 1.5 || k.atalak.length < 2){ k._orriak = null; return null; }   // kapitulu laburra: orri bakarra
  const goiMaila = Math.min.apply(null, k.atalak.map(a => a.maila));
  let unekoa = null;
  const berria = () => { unekoa = { zatiak: [], tam: 0 }; orriak.push(unekoa); };
  k.atalak.forEach((a, i) => {
    if (tam[i] > ORRI_TAMAINA * 1.6 && a.blokeak.length > 1){
      // atal handiegia: bere blokeen artean zatitu
      const zatiak = []; let z = [], zt = 0;
      a.blokeak.forEach(b => {
        const bt = kapTamaina(b);
        if (z.length && zt + bt > ORRI_TAMAINA){ zatiak.push(z); z = []; zt = 0; }
        z.push(b); zt += bt;
      });
      if (z.length){ if (zatiak.length && zt < 1200) zatiak[zatiak.length - 1] = zatiak[zatiak.length - 1].concat(z); else zatiak.push(z); }   // buztan laburra aurreko zatiari
      // izenburu hutsen ondoren (goiko mailakoa, edukirik gabe) lehen zatia orri berean doa
      const itsatsi = unekoa && unekoa.tam < 1500 && unekoa.zatiak.length && a.maila !== goiMaila;
      zatiak.forEach((bl, n) => {
        if (!(n === 0 && itsatsi)) berria();
        unekoa.zatiak.push({ a: a, blokeak: bl, n: n + 1, guztira: zatiak.length });
        unekoa.tam += ORRI_TAMAINA;
      });
      return;
    }
    if (!unekoa || a.maila === goiMaila || (unekoa.tam > 300 && unekoa.tam + tam[i] > ORRI_TAMAINA * 1.25)) berria();
    unekoa.zatiak.push({ a: a, blokeak: a.blokeak, n: 1, guztira: 1 });
    unekoa.tam += tam[i];
  });
  // orri ia hutsak (atal labur bat bakarrik, goi-mailako izenbururik gabe) aurreko orriari erantsi
  for (let i = orriak.length - 1; i > 0; i--){
    const o = orriak[i], z0 = o.zatiak[0];
    const benetan = o.zatiak.reduce((s, z) => s + kapTamaina(z.blokeak), 0);
    if (benetan < 1000 && z0.a.maila !== goiMaila && z0.n === 1 && o.zatiak.every(z => z.guztira === 1)){
      orriak[i - 1].zatiak = orriak[i - 1].zatiak.concat(o.zatiak); orriak.splice(i, 1);
    }
  }
  k._orriak = orriak;
  return orriak;
}
/* (2026-12-09) Oin-oharrak: datuetan paragrafo barruan datoz, kortxete artean («…detektatu[Badaude…]»), eta
   irakurketa eteten dute. Bistan zenbaki txiki bihurtzen dira; sakatuta, oharra bertan zabaltzen da.
   Labur-laburrak (jatorrizko orrialde-zenbakiak, «[123]») bere horretan uzten dira. */
function kapOinOharrak(body){
  let n = 0;
  body.querySelectorAll("span.j-oin").forEach(s => {
    if (s.textContent.length < 40) return;
    n++;
    const b = document.createElement("button");
    b.type = "button"; b.className = "j-oin-b"; b.textContent = String(n);
    b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-label", "Nota " + n);
    const o = document.createElement("span");
    o.className = "j-oin-t"; o.hidden = true;
    o.innerHTML = s.innerHTML.replace(/^\[/, "").replace(/\]$/, "");
    s.replaceWith(b, o);
    b.addEventListener("click", () => { o.hidden = !o.hidden; b.setAttribute("aria-expanded", String(!o.hidden)); });
  });
}
function kapTestuHutsa(html){
  // izenburu baten testu soila (formulak barne): etiketak kenduta eta entitateak ebatzita («&#8289;» ez agertzeko)
  const d = document.createElement("div"); d.innerHTML = html;
  return d.textContent.replace(/[\u2061-\u2064]/g, "").replace(/\s+/g, " ").trim();
}
function kapOrriIzena(o){
  const z = o.zatiak[0];
  return kapTestuHutsa(z.a.izenburua) + (z.guztira > 1 ? " (" + z.n + "/" + z.guztira + ")" : "");
}
function kapOrriaErakutsi(gakoa, k, non){
  const body = document.getElementById("kapbody"), toc = document.getElementById("kaptoc");
  const kat = KATALOGOA[gakoa], orriak = kapOrriak(k);
  // zein orri? «orria-N», atal baten id-a, edo ezer ez (aurkibidea)
  let zenb = 0, atalId = null;
  if (orriak && non){
    const m = /^orria-(\d+)$/.exec(non);
    if (m) zenb = Math.max(1, Math.min(orriak.length, +m[1]));
    else {
      const i = orriak.findIndex(o => o.zatiak.some(z => z.a.id === non));
      if (i >= 0){ zenb = i + 1; if (orriak[i].zatiak[0].a.id !== non) atalId = non; }
    }
  } else if (!orriak && non) atalId = non;
  const ikasgaiHtml = (window.IKASGAI && window.IKASGAI[gakoa])
    ? '<div class="kap-ikasgai" role="group" aria-label="Modo"><span class="on">Leer</span><a href="#ikasi/' + gakoa + '">Estudiar</a></div>'
    : '';
  const kick = esc(kat.aroa ? kat.aroa + ". etapa · " + kat.maila : kat.azpititulua);
  const atalHtml = z => '<h2 id="' + z.a.id + '" class="maila' + z.a.maila + '">' + z.a.izenburua +
    (z.guztira > 1 ? ' <span class="kap-zatia">(' + z.n + "/" + z.guztira + ")</span>" : "") + "</h2>" + z.blokeak.map(b => blokeaHtml(b, k)).join("");
  const gakoak = Object.keys(KATALOGOA).filter(x => KATALOGOA[x].eskuragarri || x === gakoa), gi = gakoak.indexOf(gakoa);   // webean ez daudenak saltatu
  const txartela = (href, goikoa, testua) => '<a class="kap-nav-a" href="' + href + '"><small>' + goikoa + "</small>" + esc(testua) + "</a>";
  const aurrekoKap = gi > 0 ? txartela("#kapitulua/" + gakoak[gi - 1], "← Anterior", KATALOGOA[gakoak[gi - 1]].azala) : "<span></span>";
  const hurrengoKap = gi < gakoak.length - 1 ? txartela("#kapitulua/" + gakoak[gi + 1], "Siguiente →", KATALOGOA[gakoak[gi + 1]].azala) : "";
  // (2026-12-09) «Iturburua» oina: datuetan dago, ikasleari ezkutatuta (j-barne); ?barne=1ekin ikusten da
  const iturburua = '<p class="kap-iturburua j-barne">Fuente: <code class="j-barne">edicion2/' + esc(k.iturburua) + "</code> (JAKINA, Typst).</p>";
  let html;
  if (!orriak){
    // kapitulu laburra: lehen bezala, dena orri batean
    html = '<div class="theory-head"><span class="kick" style="color:var(--accent)">' + kick + '</span><h1>' + esc(k.azala) + '</h1>' + ikasgaiHtml + '</div>' +
      k.sarrera.map(b => blokeaHtml(b, k)).join("") + k.atalak.map(a => atalHtml({ a: a, blokeak: a.blokeak, n: 1, guztira: 1 })).join("") +
      iturburua + '<nav class="kap-nav" aria-label="Kapituluen artean">' + aurrekoKap + hurrengoKap + "</nav>";
  } else if (!zenb){
    // aurkibidea: sarrera + orrien zerrenda (orri bakoitzaren atalekin)
    const zerrenda = '<ol class="kap-aurkibidea">' + orriak.map((o, i) => {
      const besteak = o.zatiak.slice(1).filter(z => z.n === 1).map(z => kapTestuHutsa(z.a.izenburua));
      return '<li><a href="#kapitulua/' + gakoa + "/orria-" + (i + 1) + '"><span class="kap-aurk-z">' + (i + 1) + '</span><span class="kap-aurk-t">' + esc(kapOrriIzena(o)) +
        (besteak.length ? '<small>' + besteak.map(esc).join(" · ") + "</small>" : "") + "</span></a></li>";
    }).join("") + "</ol>";
    html = '<div class="theory-head"><span class="kick" style="color:var(--accent)">' + kick + '</span><h1>' + esc(k.azala) + '</h1>' + ikasgaiHtml + '</div>' +
      k.sarrera.map(b => blokeaHtml(b, k)).join("") +
      '<h2 class="kap-aurk-izenb">Páginas del capítulo</h2>' + zerrenda + iturburua +
      '<nav class="kap-nav" aria-label="Kapituluen artean">' + aurrekoKap +
      txartela("#kapitulua/" + gakoa + "/orria-1", "Empezar a leer →", kapOrriIzena(orriak[0])) + "</nav>";
  } else {
    const o = orriak[zenb - 1];
    const aurr = zenb > 1 ? txartela("#kapitulua/" + gakoa + "/orria-" + (zenb - 1), "← Página anterior", kapOrriIzena(orriak[zenb - 2]))
      : txartela("#kapitulua/" + gakoa, "← Índice", k.azala);
    const hurr = zenb < orriak.length ? txartela("#kapitulua/" + gakoa + "/orria-" + (zenb + 1), "Página siguiente →", kapOrriIzena(orriak[zenb]))
      : (hurrengoKap ? hurrengoKap.replace("Siguiente →", "Capítulo siguiente →") : "");
    html = '<div class="theory-head kap-head-txikia"><a class="kick kap-gora" href="#kapitulua/' + gakoa + '">↑ ' + esc(k.azala) + '</a>' +
      '<span class="kap-orri-zenb">' + zenb + " / " + orriak.length + '</span>' + ikasgaiHtml + '</div>' +
      o.zatiak.map(atalHtml).join("") +
      '<nav class="kap-nav" aria-label="Entre páginas">' + aurr + hurr + "</nav>";
  }
  body.innerHTML = html;
  body.dataset.orria = String(zenb);
  formulakJarri(body, k);
  kapOinOharrak(body);
  if (window.jakinaBarnekoak) window.jakinaBarnekoak(body);
  // (UX 2026-10-20) irisgarritasuna: irudi orori alt bat, ez badu (prop. 16)
  body.querySelectorAll("img:not([alt])").forEach(im => { im.alt = "Irudia"; });
  // alboko aurkibidea: orriak (orrikatuta badago) edo atalak (kapitulu laburra)
  toc.classList.toggle("kap-toc-orriak", !!orriak);
  toc.innerHTML = orriak
    ? '<div class="toc-title">Páginas del capítulo</div><ol>' +
      '<li><a href="#kapitulua/' + gakoa + '" aria-current="' + (!zenb) + '">Índice</a></li>' +
      orriak.map((o, i) => '<li><a href="#kapitulua/' + gakoa + "/orria-" + (i + 1) + '" aria-current="' + (zenb === i + 1) + '"' + (zenb === i + 1 ? ' class="active"' : "") + ">" +
        esc(kapOrriIzena(o)) + "</a></li>").join("") + "</ol>"
    : '<div class="toc-title">Secciones del capítulo</div><ol>' +
      k.atalak.map(a => '<li><a href="#kapitulua/' + gakoa + "/" + a.id + '" data-atala="' + a.id + '">' + a.izenburua.replace(/<[^>]+>/g, "") + "</a></li>").join("") + "</ol>";
  /* (dsh-2, 19-10) zubiak B1 → Logika-txokoa: «Txokoan probatu» kaxa atal horien azpian.
     Aditiboa eta atzeraezina; ez du datuik aldatzen. Taula zubiak_logika.js-en (dagoela konprobatuta). */
  if (typeof ZUBIAK_LOGIKA !== "undefined" && typeof ZUBIAK_GAKOA !== "undefined" && gakoa === ZUBIAK_GAKOA) ZUBIAK_LOGIKA.forEach(z => {
    const h = body.querySelector('h2[id="' + z.b1 + '"]'); if (!h) return;
    if (h.nextElementSibling && h.nextElementSibling.classList && h.nextElementSibling.classList.contains("zubia")) return;
    h.insertAdjacentHTML("afterend", '<p class="zubia"><span class="zubia-et">' + ZUBIAK_TXT.txokoan + '</span> <a href="#txokoa/' + esc(z.pieza) + '">' + esc(z.etiketa) + " →</a></p>");
  });
  const aktiboa = toc.querySelector("a.active"); if (aktiboa && aktiboa.scrollIntoView) aktiboa.scrollIntoView({ block: "nearest" });
  if (atalId) kapAtalera(atalId); else window.scrollTo(0, 0);
}
function kapAtalera(id){
  const h = id && document.getElementById(id); if (h) h.scrollIntoView({ block: "start" });
  document.querySelectorAll("#kaptoc a[data-atala]").forEach(a => a.setAttribute("aria-current", a.dataset.atala === id ? "true" : "false"));
}
window.loadKapitulua = loadKapitulua;
