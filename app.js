/* ============ MES FINANCES : app.js (v3) ============
   Écrans et saisie. Les calculs sont dans core.js, les icônes dans icons.js. */

/* ============ CATÉGORIES ============ (k : 0 = besoin, 1 = envie) */
const BASE_CATS = [
  { id: "alim", n: "Courses", i: "shopping-cart", c: "#0e8f6e", k: 0 },
  { id: "loge", n: "Logement", i: "house", c: "#2f6fdb", k: 0 },
  { id: "transp", n: "Transport", i: "tram-front", c: "#7a5ae0", k: 0 },
  { id: "resto", n: "Resto", i: "utensils", c: "#d9641a", k: 1 },
  { id: "loisir", n: "Loisirs", i: "gamepad-2", c: "#b27c00", k: 1 },
  { id: "sante", n: "Santé", i: "heart-pulse", c: "#d0453a", k: 0 },
  { id: "shop", n: "Shopping", i: "shopping-bag", c: "#cf3a84", k: 1 },
  { id: "abo", n: "Abos", i: "smartphone", c: "#0c86a0", k: 1 },
  { id: "autre", n: "Autre", i: "package", c: "#64766e", k: 1 }
];
const INCOME_CATS = [
  { id: "salaire", n: "Salaire", i: "briefcase", c: "#0e7c66" },
  { id: "freelance", n: "Freelance", i: "laptop", c: "#2f6fdb" },
  { id: "cadeau", n: "Cadeau", i: "gift", c: "#cf3a84" },
  { id: "autre_in", n: "Autre", i: "coins", c: "#64766e" }
];
const SAVE_CAT = { id: "save", n: "Épargne", i: "piggy-bank", c: "#2f62d9" };
const CUSTOM_COLORS = ["#8a5a2b", "#5b6abf", "#3d8a3a", "#a1478f", "#9a6b00", "#3a7d92"];
const CAT_ICONS = ["users", "baby", "paw-print", "dumbbell", "book-open", "shirt", "wrench", "fuel", "zap", "wifi", "landmark", "hand-coins", "heart", "plane", "graduation-cap", "gift"];
const GOAL_ICONS = ["target", "shield", "plane", "house", "car", "laptop", "graduation-cap", "gift", "umbrella", "heart"];
const TEMPLATES = [
  { type: "income", cat: "salaire", label: "Salaire" }, { type: "expense", cat: "loge", label: "Loyer" },
  { type: "expense", cat: "loge", label: "Électricité" }, { type: "expense", cat: "transp", label: "Navigo" },
  { type: "expense", cat: "abo", label: "Internet" }, { type: "expense", cat: "abo", label: "Forfait mobile" },
  { type: "expense", cat: "sante", label: "Mutuelle" }, { type: "expense", cat: "transp", label: "Assurance auto" },
  { type: "expense", cat: "abo", label: "Streaming" }, { type: "save", cat: "save", label: "Épargne automatique" }
];
const expCats = () => [...BASE_CATS, ...DB.cats.map((c, i) => ({ ...c, c: CUSTOM_COLORS[i % CUSTOM_COLORS.length] }))];
const catOf = id => expCats().find(c => c.id === id) || INCOME_CATS.find(c => c.id === id) || (id === "save" ? SAVE_CAT : BASE_CATS[8]);

/* ============ DONNÉES ============ */
const PREVIEW = window.PREVIEW || null;                // aperçu avec données d'exemple (jamais dans l'app publiée)
const KEY = PREVIEW ? "mesfinances_apercu" : "mesfinances_v3";
const OLD_KEYS = PREVIEW ? [] : ["mesfinances_v2", "mesfinances_v1"]; // lues une fois, jamais modifiées
let DB = load();

function load() {
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const d = read(KEY); if (d) return Core.fix(d);
  for (const k of OLD_KEYS) { const o = read(k); if (o) { const m = Core.fix(o); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* réessayé au prochain save() */ } return m; } }
  return Core.fix(PREVIEW ? PREVIEW.seed(Core) : {});
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; }
  catch (e) { if (!PREVIEW) toast("Enregistrement impossible : l'espace de stockage est plein ou bloqué."); return false; }
}

/* ============ ÉTAT DE L'ÉCRAN ============ */
const today = () => Core.iso(new Date());
const curM = () => Core.ymOf(today());
const ui = { tab: "home", seg: "ops", month: curM(), q: "", serie: "end", horizon: "year", pick: null, adj: {}, bm: curM(), past: false, sseg: "goals", ci: { m: 100, y: 10, r: 4 } };

/* ============ TEXTE ============ */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const MON = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MOS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const mName = m => MON[+m.slice(5) - 1];
const mLong = m => mName(m) + " " + m.slice(0, 4);
const mShort = m => MOS[+m.slice(5) - 1];
const cap = s => s[0].toUpperCase() + s.slice(1);
const de = s => (/^[aeiouyéèêâôh]/i.test(s) ? "d'" : "de ") + s;
const dShort = d => { const n = +d.slice(8); return (n === 1 ? "1er" : n) + " " + mShort(d.slice(0, 7)); };
const dYear = d => dShort(d) + (d.slice(0, 4) !== today().slice(0, 4) ? " " + d.slice(0, 4) : "");
const dFull = d => { const n = +d.slice(8); return (n === 1 ? "1er" : n) + " " + mName(d.slice(0, 7)) + (d.slice(0, 4) !== today().slice(0, 4) ? " " + d.slice(0, 4) : ""); };
const dRel = d => d === today() ? "aujourd'hui" : d === Core.addD(today(), 1) ? "demain" : d === Core.addD(today(), -1) ? "hier" : "le " + dFull(d);
const cur = () => DB.settings.currency;
function eurT(n, o = {}) {       // texte brut ; o.r : arrondi à l'unité, o.s : signe +
  const v = o.r ? Math.round(n) : Core.r2(n), dec = Number.isInteger(v) ? 0 : 2;
  return (v < 0 ? "−" : o.s && v > 0 ? "+" : "") + Math.abs(v).toLocaleString("fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (o.nu ? "" : "\u00a0" + cur());
}
const eur = (n, o) => `<span class="m nw">${esc(eurT(n, o))}</span>`;

/* ============ PETITS COMPOSANTS ============ */
const tile = c => `<span class="tile" style="--c:${c.c}">${icon(c.i)}</span>`;
const seg = (cls, action, opts, val) => `<div class="${cls}" role="group">${opts.map(([v, l]) => `<button type="button" data-a="${action}" data-v="${v}" aria-pressed="${v === val}">${l}</button>`).join("")}</div>`;
const link = (a, v, label) => `<button class="link" data-a="${a}" data-v="${esc(v)}">${label}${icon("chevron-right", "s")}</button>`;
const head = (title, right = "") => `<div class="row sp"><h2>${title}</h2>${right}</div>`;
const fl = (label, html) => `<label class="fl"><span>${label}</span>${html}</label>`;
const money = (id, v, ph = "0") => `<div class="unit"><input class="inp" id="${id}" inputmode="decimal" autocomplete="off" placeholder="${ph}" value="${v ? esc(String(v).replace(".", ",")) : ""}"><em>${esc(cur())}</em></div>`;
const topbar = (title) => `<div class="top"><h1>${title}</h1><div class="row" style="gap:0">
  <button class="ib" data-a="hide" aria-label="${DB.settings.hide ? "Afficher" : "Masquer"} les montants" aria-pressed="${DB.settings.hide}">${icon(DB.settings.hide ? "eye-off" : "eye")}</button>
  <button class="ib" data-a="go" data-v="settings" aria-label="Réglages" style="margin-right:-10px">${icon("settings")}</button></div></div>`;

function toast(msg, undo) {
  const el = $("toast"); el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button data-a="undo">Annuler</button>` : ""}`;
  toast.snap = undo || null; el.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), undo ? 6000 : 2600);
}
/* Fenêtre de confirmation : renvoie la valeur du bouton choisi, ou null */
function ask(title, text, buttons) {
  return new Promise(done => {
    const d = $("ask"); let val = null;
    d.innerHTML = `<div class="sb" style="padding-top:20px"><h2>${title}</h2><p class="mut" style="margin:8px 0 18px">${text}</p>
      ${buttons.map(([v, l, c]) => `<button class="btn ${c || ""}" data-k="${v}" style="margin-top:8px">${l}</button>`).join("")}
      <button class="btn g" data-k="" style="margin-top:8px">Annuler</button></div>`;
    d.onclick = e => { const b = e.target.closest("[data-k]"); if (b) { val = b.dataset.k || null; d.close(); } else if (e.target === d) d.close(); };
    d.onclose = () => done(val);
    d.showModal();
  });
}
function openSheet(title, body, foot) {
  const d = $("sheet");
  d.innerHTML = `<div class="sh"><h2>${title}</h2><button class="ib" data-a="close" aria-label="Fermer">${icon("x")}</button></div>
    <div class="sb">${body}<div class="err" id="err" role="alert"></div></div>${foot ? `<div class="sf">${foot}</div>` : ""}`;
  if (!d.open) d.showModal();
}
const closeSheet = () => { if ($("sheet").open) $("sheet").close(); };
const err = m => { $("err").textContent = m; $("err").scrollIntoView({ block: "nearest" }); };

/* ============ PRÉVISION PARTAGÉE ============ */
const horizon = () => ui.horizon === "year" ? today().slice(0, 4) + "-12" : Core.addM(curM(), 12);
const sim = (o = {}) => Core.simulate(DB, { today: today(), end: horizon(), expCats: expCats().map(c => c.id), incCats: INCOME_CATS.map(c => c.id), ...o });
/* L'autre scénario (rythme moyen ou budget alloué). Rien à comparer sans enveloppe, ni sur l'épargne seule */
const altSim = () => Object.keys(DB.budgets).length && ui.serie !== "endSav" ? sim({ basis: DB.settings.basis === "budget" ? "habit" : "budget" }) : null;
const firstM = () => DB.tx.reduce((a, t) => t.date < a ? t.date : a, today()).slice(0, 7);
/* Le passé affiché à gauche de la courbe : depuis janvier, avec au moins 3 mois de recul si on les a */
function pastRows(n = 3) {
  const c = curM(), jan = c.slice(0, 4) + "-01", back = Core.addM(c, -n);
  let from = jan < back ? jan : back; if (from < firstM()) from = firstM();
  return from < c ? Core.history(DB, from, Core.addM(c, -1)) : [];
}

/* ============ COURBE DE L'ANNÉE ============ */
const LINE = { habit: { c: "#ffc53d", d: "1 6", n: "Rythme moyen" }, budget: { c: "#8fe0ff", d: "9 6", n: "Budget alloué" } };
/* s : prévision de référence ; alt : l'autre prévision (facultative), tracée en plus */
function drawCurve(svg, past, s, key, sel, alt) {
  const val = r => key === "tot" ? r.end + r.endSav : r[key], now = key === "tot" ? s.startBal + s.startSav : key === "end" ? s.startBal : s.startSav;
  const ms = [...past, ...s.rows], n = ms.length, W = svg.clientWidth, H = +svg.dataset.h, padT = 14, padB = 30, padX = 10;
  if (!W) return;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.style.height = H + "px";
  const X = f => padX + f * (W - 2 * padX), t = today(), tf = (past.length + (+t.slice(8) - 1) / Core.dim(curM())) / n;
  const real = [], fut = [[tf, now]];
  if (past.length) {
    const p = Core.addM(past[0].m, -1), d = Core.atDay(p, 31), a = Core.balanceAt(DB, d), b = Core.savingsAt(DB, d);
    real.push([0, key === "tot" ? a + b : key === "end" ? a : b]);
    past.forEach((r, i) => real.push([(i + 1) / n, val(r)]));
  }
  real.push([tf, now]);
  s.rows.forEach((r, i) => fut.push([(past.length + i + 1) / n, val(r)]));
  const ref = LINE[DB.settings.basis], oth = LINE[DB.settings.basis === "budget" ? "habit" : "budget"];
  const fut2 = alt ? [[tf, now], ...alt.rows.map((r, i) => [(past.length + i + 1) / n, val(r)])] : [];
  const all = [...real, ...fut, ...fut2].map(p => p[1]); let lo = Math.min(...all), hi = Math.max(...all);
  if (hi - lo < 1) { hi += 1; lo -= 1; }
  const Y = v => padT + (hi - v) / (hi - lo) * (H - padT - padB);
  const path = a => a.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join("");
  const base = H - padB + 6, end = fut[fut.length - 1];
  let g = `<path d="${path(fut)}L${X(1)} ${base}L${X(tf)} ${base}Z" fill="${ref.c}" opacity=".13"/>`;
  if (real.length > 1) g += `<path d="${path(real)}L${X(tf)} ${base}L${X(real[0][0])} ${base}Z" fill="#fff" opacity=".1"/>`;
  if (lo < 0 && hi > 0) g += `<path d="M${X(0)} ${Y(0)}H${X(1)}" stroke="#ff9d8a" stroke-width="1.5"/><text x="${X(0) + 2}" y="${Y(0) - 5}">0</text>`;
  ms.forEach((r, i) => {
    const on = r.m === sel, cx = X((i + .5) / n);
    if (on) g += `<path d="M${X((i + 1) / n)} ${padT - 8}V${base}" stroke="#fff" stroke-width="1.5" opacity=".6"/>`;
    g += `<text class="${on || (!sel && r.m === curM()) ? "on" : ""}" x="${cx}" y="${H - 7}" text-anchor="middle">${n > 13 ? MON[+r.m.slice(5) - 1][0].toUpperCase() : n > 9 && W < 420 ? MON[+r.m.slice(5) - 1].slice(0, 1).toUpperCase() : mShort(r.m).replace(".", "")}</text>`;
  });
  const line = (p, l) => `<path d="${path(p)}" fill="none" stroke="${l.c}" stroke-width="3" stroke-dasharray="${l.d}" stroke-linecap="${l === LINE.habit ? "round" : "butt"}"/>`;
  /* le budget toujours dessous, pour que les deux restent visibles si elles se superposent */
  const two = [[fut, ref], ...(alt ? [[fut2, oth]] : [])].sort((a, b) => (a[1] === LINE.habit) - (b[1] === LINE.habit));
  two.forEach(x => { g += line(...x); });
  if (real.length > 1) g += `<path d="${path(real)}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  const dot = (p, c) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="6" fill="${c}" stroke="var(--field)" stroke-width="3"/>`;
  if (alt) g += dot(fut2[fut2.length - 1], oth.c);
  g += dot(fut[0], "#fff") + dot(end, ref.c);
  const si = ms.findIndex(r => r.m === sel);
  if (si >= 0) { if (alt && !ms[si].real) g += dot(fut2[si - past.length + 1], oth.c); g += dot([(si + 1) / n, val(ms[si])], ms[si].real ? "#fff" : ref.c); }
  ms.forEach((r, i) => { g += `<rect data-a="pick" data-v="${r.m}" x="${X(i / n)}" y="0" width="${(W - 2 * padX) / n}" height="${H}" fill="transparent" style="cursor:pointer"><title>${cap(mLong(r.m))} : ${esc(eurT(val(r), { r: 1 }))}${r.real ? "" : " (prévu)"}</title></rect>`; });
  svg.innerHTML = g;
}
function drawBars(svg, rows) {
  const W = svg.clientWidth, H = 130, n = rows.length, hi = Math.max(1, ...rows.map(r => Math.max(r.inc, r.out))), step = W / n, w = Math.min(14, (step - 6) / 2);
  if (!W) return;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.style.height = H + "px";
  const h = v => Math.max(v > 0 ? 2 : 0, v / hi * (H - 32));
  const b = (x, v, c, f) => { const y = H - 24 - h(v); return v > 0 ? `<path d="M${x} ${H - 24}V${y + 3}q0-3 3-3h${w - 6}q3 0 3 3V${H - 24}Z" fill="${c}" opacity="${f ? .45 : 1}"/>` : ""; };
  svg.innerHTML = `<path d="M0 ${H - 23.5}H${W}" stroke="var(--line)"/>` + rows.map((r, i) => {
    const cx = (i + .5) * step;
    return b(cx - w - 1, r.inc, "var(--in)", !r.real) + b(cx + 1, r.out, "var(--out)", !r.real) +
      `<text x="${cx}" y="${H - 6}" text-anchor="middle">${n > 9 ? MON[+r.m.slice(5) - 1][0].toUpperCase() : mShort(r.m).replace(".", "")}</text>
       <rect data-a="openMonth" data-v="${r.m}" x="${i * step}" y="0" width="${step}" height="${H}" fill="transparent" style="cursor:pointer"><title>${cap(mLong(r.m))} : ${esc(eurT(r.inc, { r: 1 }))} entrées, ${esc(eurT(r.out, { r: 1 }))} sorties</title></rect>`;
  }).join("");
}

/* ============ RENDU ============ */
const NAV = [["home", "house", "Accueil"], ["budget", "wallet", "Budget"], ["forecast", "trending-up", "Prévisions"], ["savings", "piggy-bank", "Épargne"]];
function render() {
  document.body.classList.toggle("hide", DB.settings.hide);
  NAV.forEach(([t]) => t === ui.tab ? $("nav-" + t).setAttribute("aria-current", "page") : $("nav-" + t).removeAttribute("aria-current"));
  $("view").innerHTML = ({ home: viewHome, budget: viewBudget, forecast: viewForecast, savings: viewSavings, settings: viewSettings, simu: viewSimu })[ui.tab]();
  draw();
}
function draw() {
  document.querySelectorAll("svg[data-curve]").forEach(el => {
    const f = ui.tab === "forecast";
    drawCurve(el, pastRows(f ? 3 : 2), sim(), f ? ui.serie : "end", f ? ui.pick : null, f ? altSim() : null);
  });
  const b = document.querySelector("svg[data-bars]"); if (b) drawBars(b, tableRows(sim()));
}
new ResizeObserver(() => draw()).observe($("view"));

/* ============ LIGNES ============ */
function txTitle(t) {
  if (t.label) return t.label;
  if (t.type === "save") { const g = DB.goals.find(g => g.id === t.goal); return (t.amount < 0 ? "Retrait" : "Épargne") + (g ? " : " + g.name : ""); }
  return catOf(t.cat).n;
}
function txLine(t, showDate) {
  const c = t.type === "save" ? SAVE_CAT : catOf(t.cat), fut = t.date > today(), sub = [];
  if (showDate) sub.push(cap(dRel(t.date).replace(/^le /, "")));
  if (t.label && t.label !== c.n) sub.push(c.n); if (t.rec) sub.push("récurrent"); else if (t.x && !fut) sub.push("exceptionnel");
  const e = Core.effect(t);
  return `<button class="li" data-a="editTx" data-v="${esc(t.id)}">${tile(c)}<span class="grow"><span class="t" style="display:block">${esc(txTitle(t))}</span><span class="d">${fut ? `<span class="prev">prévu</span> ` : ""}${esc(sub.join(", "))}</span></span><span class="a ${e > 0 ? "pos" : ""}">${eur(e, { s: 1 })}</span></button>`;
}
function recLine(r, date, bare) {
  const c = r.type === "save" ? SAVE_CAT : catOf(r.cat), e = r.type === "income" ? r.amount : -r.amount, g = DB.goals.find(g => g.id === r.goal);
  const every = { 1: "chaque mois", 2: "tous les 2 mois", 3: "chaque trimestre", 6: "tous les 6 mois", 12: "chaque année" }[r.freq];
  return `<button class="li" data-a="editRec" data-v="${esc(r.id)}">${tile(c)}<span class="grow"><span class="t" style="display:block">${esc(r.label || (g ? "Épargne : " + g.name : c.n))}</span><span class="d">${date ? `<span class="prev">prévu</span> ${bare ? "récurrent" : dYear(date)}` : Core.over(r) ? "terminé" : r.freq === 1 ? `Le ${r.day === 1 ? "1er" : r.day} du mois${r.auto ? "" : ", à confirmer"}` : `${cap(every)}, ${dYear(r.next)}`}</span></span><span class="a ${e > 0 ? "pos" : ""}">${eur(e, { s: 1 })}</span></button>`;
}

/* ============ ACCUEIL ============ */
function viewHome() {
  const s = sim(), t = today(), has = DB.open != null, c = curM();
  const hasFix = DB.rec.some(r => r.type === "expense"), hasSav = DB.goals.length > 0;
  const hero = `<div class="field"><div class="in">${topbar("Mes Finances")}
    ${has ? `<button class="ends" data-a="setBalance" style="width:100%"><div><span class="mut">Sur ton compte</span><span class="num m">${esc(eurT(s.startBal, { r: 1 }))}</span></div>
      <div><span class="mut">Prévu fin ${mName(horizon())}</span><span class="num p m">${esc(eurT(s.endBal, { r: 1 }))}</span></div></button>`
      : `<div style="padding-block:12px 6px"><p style="font-size:22px;font-weight:750;line-height:1.25">Combien as-tu sur ton compte ?</p><p class="mut" style="margin:6px 0 14px">C'est le point de départ de ta prévision jusqu'en décembre.</p><button class="btn" data-a="setBalance" style="background:var(--sun);color:#3a2900">Indiquer mon solde</button></div>`}
    </div><div class="in" style="padding-inline:8px;${has || DB.tx.length || DB.rec.length ? "" : "height:20px;overflow:hidden;visibility:hidden"}"><svg class="curve" data-curve data-h="170" role="img" aria-label="Solde du compte mois par mois, prévu à ${esc(eurT(s.endBal, { r: 1 }))} fin ${mName(horizon())}"></svg></div></div>`;

  /* Mise en route */
  const todo = [[has, "setBalance", "", "wallet", "Le solde de ton compte"], [DB.rec.some(r => r.type === "income"), "tpl", "0", "briefcase", "Ton salaire"], [hasFix, "openSeg", "rec", "repeat", "Ton loyer et tes charges fixes"], [hasSav, "editGoal", "", "piggy-bank", "Un objectif d'épargne"]];
  const left = todo.filter(x => !x[0]);
  const setup = left.length && !DB.settings.setupDone ? `<section>${head("Pour une prévision fiable", `<span class="mut sm">${4 - left.length} sur 4</span>`)}
    ${left.map(x => `<button class="li" data-a="${x[1]}" data-v="${x[2]}"><span class="tile" style="--c:var(--brand)">${icon(x[3])}</span><span class="grow t">${x[4]}</span>${icon("plus")}</button>`).join("")}</section>` : "";

  /* Alertes */
  const notes = [];
  Core.waiting(DB, t).forEach(r => notes.push(`<button class="note" data-a="confirm" data-v="${esc(r.id)}">${icon("calendar-clock")}<span class="grow">${esc(r.label || catOf(r.cat).n)}, ${eur(r.amount)} prévu ${dRel(r.next)} : à confirmer</span>${icon("chevron-right")}</button>`));
  if (has && s.low.v < 0) notes.push(`<button class="note bad" data-a="go" data-v="forecast">${icon("triangle-alert")}<span class="grow">Découvert prévu : ${eur(s.low.v, { r: 1 })} ${dRel(s.low.date)}</span>${icon("chevron-right")}</button>`);
  expCats().forEach(k => {
    const b = DB.budgets[k.id], v = b ? Core.spent(DB, c, k.id, t) : 0; if (!b || v < b * .8) return;
    notes.push(`<button class="note ${v > b ? "bad" : ""}" data-a="openSeg" data-v="env">${icon("triangle-alert")}<span class="grow">${esc(k.n)} : ${v > b ? `enveloppe dépassée de ${eur(v - b)}` : `il reste ${eur(b - v)} sur ${eur(b)}`}</span>${icon("chevron-right")}</button>`);
  });
  const dbl = doubleNotes();
  const age = DB.settings.lastExport ? (new Date(t) - new Date(DB.settings.lastExport)) / 864e5 : 999;
  if (!PREVIEW && DB.tx.length > 40 && age > 45) notes.push(`<button class="note" data-a="exportJSON">${icon("download")}<span class="grow">Aucune sauvegarde récente. Exporter tes données maintenant</span>${icon("chevron-right")}</button>`);

  const month = bilanBlock(s, has);

  /* À venir (30 jours) */
  const lim = Core.addD(t, 30), up = [];
  DB.tx.forEach(x => { if (x.date > t && x.date <= lim) up.push([x.date, txLine(x, true)]); });
  DB.rec.forEach(r => { if (r.next > t) Core.occurrences(r, t, lim).forEach(d => up.push([d, recLine(r, d)])); });
  up.sort((a, b) => a[0] < b[0] ? -1 : 1);
  const coming = up.length ? `<section>${head("À venir", link("openSeg", "rec", "Récurrents"))}${up.slice(0, 4).map(x => x[1]).join("")}</section>` : "";

  const last = DB.tx.filter(x => x.date <= t).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? 1 : -1).slice(0, 5);
  const recent = `<section>${head("Dernières opérations", last.length ? link("openSeg", "ops", "Tout voir") : "")}
    ${last.length ? last.map(x => txLine(x, true)).join("") : `<p class="empty">Rien pour l'instant. Ajoute ta première dépense avec le bouton +.</p>`}</section>`;
  const demo = PREVIEW ? `<section><div class="row sp"><span class="mut sm grow">Aperçu avec des données d'exemple. Rien ici ne vient de ton téléphone.</span><button class="btn g t" data-a="wipe">Repartir de zéro</button></div></section>` : "";
  return hero + `<div class="in">${notes.length || dbl ? `<div style="padding-top:18px">${dbl}${notes.slice(0, 4).join("")}</div>` : ""}${setup}${month}${suggestBlock()}${coming}${recent}${demo}</div>`;
}
function suggestBlock() {
  const l = Core.suggestions(DB, today()); if (!l.length) return "";
  return `<section>${head("Ça revient tous les mois ?")}<p class="mut sm" style="margin:-8px 0 6px">Ajoute-les en récurrent : plus besoin de les ressaisir.</p>
    ${l.map((x, i) => `<div class="li">${tile(catOf(x.cat))}<span class="grow"><span class="t" style="display:block">${esc(x.label || catOf(x.cat).n)}</span><span class="d">${eur(x.amount)} vers le ${x.day === 1 ? "1er" : x.day}</span></span>
    <button class="ib" data-a="sugNo" data-v="${i}" aria-label="Ignorer">${icon("x")}</button><button class="btn t" data-a="sugYes" data-v="${i}">Ajouter</button></div>`).join("")}</section>`;
}

/* ============ BUDGET ============ */
function viewBudget() {
  const m = ui.month, t = today(), c = curM(), fut = m > c, rows = fut ? null : Core.history(DB, m, m)[0];
  const totB = expCats().reduce((a, k) => a + (DB.budgets[k.id] || 0), 0);
  const h = horizon() < m ? m : horizon(), fr = m >= c ? Core.simulate(DB, { today: t, end: h, expCats: expCats().map(k => k.id), incCats: INCOME_CATS.map(k => k.id) }).rows.find(r => r.m === m) : null;
  const done = m === c ? Core.monthReal(DB, m, t) : rows, out = fut ? fr.out : done.fix + done.vari + done.plan, inc = fut ? fr.inc : done.inc;
  const field = `<div class="field"><div class="in">${topbar("Budget")}
    <div class="mnav"><button class="ib" data-a="month" data-v="-1" aria-label="Mois précédent" style="margin-left:-10px">${icon("chevron-left")}</button><b>${cap(mLong(m))}</b><button class="ib" data-a="month" data-v="1" aria-label="Mois suivant" style="margin-right:-10px">${icon("chevron-right")}</button></div>
    <div class="ends" style="padding:4px 0 16px"><div><span class="mut">${fut ? "Sorties prévues" : "Dépensé"}</span><span class="num ${fut ? "p" : ""} m">${esc(eurT(out, { r: 1 }))}</span></div><div><span class="mut">${fut ? "Revenus prévus" : "Revenus"}</span><span class="num ${fut ? "p" : ""} m">${esc(eurT(inc, { r: 1 }))}</span></div></div>
    <div style="padding-bottom:16px">${seg("fseg", "seg", [["ops", "Opérations"], ["env", "Enveloppes"], ["rec", "Récurrents"]], ui.seg)}</div></div></div>`;
  return field + `<div class="in">${ui.seg === "ops" ? segOps(m) : ui.seg === "env" ? segEnv(m, totB, fr) : segRec()}</div>`;
}
function segOps() {
  return `<div style="padding-top:16px;position:relative"><input class="inp" id="q" type="search" placeholder="Rechercher dans tous les mois" aria-label="Rechercher une opération" value="${esc(ui.q)}"></div><div id="ops">${opsList()}</div>`;
}
function opsList() {
  const t = today(), m = ui.month, q = Core.norm(ui.q);
  let list = q ? DB.tx.filter(x => Core.norm(txTitle(x) + " " + catOf(x.cat).n + " " + x.amount).includes(q)) : DB.tx.filter(x => Core.ymOf(x.date) === m);
  const items = list.map(x => ({ d: x.date, h: txLine(x), e: Core.effect(x), id: x.id }));
  if (!q && m >= curM()) DB.rec.forEach(r => Core.occurrences(r, t, Core.atDay(m, 31)).forEach(d => { if (Core.ymOf(d) === m) items.push({ d, h: recLine(r, d, true), e: r.type === "income" ? r.amount : -r.amount, id: "" }); }));
  if (!items.length) return q ? `<section><p class="empty">Aucune opération ne correspond à « ${esc(ui.q)} ».</p></section>` : `<section><p class="empty">Aucune opération en ${mLong(m)}.</p><button class="btn" data-a="add">${icon("plus")}Ajouter une opération</button></section>`;
  items.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : a.id < b.id ? 1 : -1);
  const shown = items.slice(0, 300); let last = "", h = "";
  shown.forEach(x => {
    if (x.d !== last) { if (last) h += "</div>"; const sum = shown.filter(y => y.d === x.d).reduce((a, y) => a + y.e, 0); h += `<div class="day"><span>${cap(dRel(x.d).replace(/^le /, ""))}</span><span>${eur(sum, { s: 1 })}</span></div><div>`; last = x.d; }
    h += x.h;
  });
  return `<section>${q ? `<p class="mut sm" style="margin-bottom:12px">${items.length} opération${items.length > 1 ? "s" : ""}, total ${eur(items.reduce((a, x) => a + x.e, 0), { s: 1 })}</p>` : ""}${h}</div></section>`;
}
function segEnv(m, totB, fr) {
  const t = today(), c = curM(), pm = Core.addM(m, -1), same = m === c ? Core.atDay(pm, +t.slice(8)) : null;
  const sp = k => m > c ? 0 : Core.spent(DB, m, k.id, m === c ? t : null);
  const list = expCats().map(k => ({ k, v: sp(k), b: DB.budgets[k.id] || 0, p: Core.spent(DB, pm, k.id, same) })).sort((a, b) => (b.b > 0) - (a.b > 0) || b.v - a.v);
  const tv = list.reduce((a, x) => a + x.v, 0), inEnv = list.filter(x => x.b).reduce((a, x) => a + x.v, 0), max = Math.max(1, ...list.map(x => x.v));
  const top = totB ? `<div class="row sp" style="margin:0 0 6px"><span class="b">${eur(inEnv, { r: 1 })} <span class="mut">sur ${eur(totB, { r: 1 })} d'enveloppes</span></span><span class="b ${inEnv > totB ? "neg" : ""}">${Math.round(inEnv / totB * 100)} %</span></div><div class="bar"><i style="--c:${inEnv > totB ? "var(--bad)" : "var(--brand)"};width:${Math.min(100, inEnv / totB * 100)}%"></i></div>` : `<p class="mut">Fixe un plafond mensuel par catégorie. Il reste valable tous les mois, avec une alerte à 80 % et au dépassement.</p>`;
  const lines = list.map(x => {
    const fx = Core.fixedOf(DB, x.k.id), over = x.b && x.v > x.b, r = x.b ? x.v / x.b : 0, d = Core.r2(x.v - x.p);
    const delta = m <= c && x.p > 0 && Math.abs(d) >= 1 ? `${d > 0 ? "+" : "−"}${eur(Math.abs(d), { r: 1 })} par rapport à ${mName(pm)}${same ? " à la même date" : ""}` : "";
    return `<button class="li" data-a="editBudget" data-v="${x.k.id}" style="align-items:flex-start;padding-block:13px">${tile(x.k)}<span class="grow"><span class="row sp" style="gap:8px"><span class="t">${esc(x.k.n)}</span><span class="b nw">${eur(x.v, { r: 1 })}${x.b ? `<span class="mut"> / ${eurT(x.b, { r: 1, nu: 1 })}</span>` : ""}</span></span>
      <span class="bar" style="margin:6px 0 5px"><i style="--c:${over ? "var(--bad)" : x.k.c};width:${x.b ? Math.min(100, r * 100) : x.v / max * 100}%"></i></span>
      <span class="d" style="display:block">${x.b ? (over ? `<b class="neg">Dépassé de ${eur(x.v - x.b)}</b>` : `Reste ${eur(x.b - x.v)}`) : "Sans enveloppe"}${fx ? (x.b && fx > x.b + .5 ? `. <b class="neg">Tes récurrents font déjà ${eur(fx, { r: 1 })}</b>` : `. Récurrents : ${eur(fx, { r: 1 })} par mois`) : ""}${delta ? ". " + delta : ""}</span></span></button>`;
  }).join("");
  /* Comparaison avec le mois précédent */
  let cmp = "";
  if (m <= c) {
    const A = m === c ? Core.monthReal(DB, m, t) : Core.monthReal(DB, m), B = Core.monthReal(DB, pm, same), o = x => x.fix + x.vari + x.plan;
    const r = (l, a, b) => `<tr><td>${l}</td><td>${eur(b, { r: 1 })}</td><td>${eur(a, { r: 1 })}</td><td>${eur(a - b, { r: 1, s: 1 })}</td></tr>`;
    cmp = `<section>${head(`Comparé à ${mName(pm)}`)}${same ? `<p class="mut sm" style="margin:-8px 0 6px">Les deux mois arrêtés au ${+t.slice(8)}</p>` : ""}<table><thead><tr><th></th><th>${cap(mShort(pm))}</th><th>${cap(mShort(m))}</th><th>Écart</th></tr></thead><tbody>${r("Revenus", A.inc, B.inc)}${r("Dépenses", o(A), o(B))}${r("Épargne", A.sav, B.sav)}${r("Solde du mois", A.inc - o(A) - A.sav, B.inc - o(B) - B.sav)}</tbody></table></section>`;
  }
  return `<section>${head("Enveloppes", link("allBudgets", "", "Tout régler"))}${top}<div style="margin-top:10px">${lines}</div><button class="btn g" data-a="newCat" style="margin-top:12px">${icon("plus")}Créer une catégorie</button></section>${cmp}`;
}
function segRec() {
  const grp = (type, title) => {
    const l = DB.rec.filter(r => r.type === type).sort((a, b) => Core.over(a) - Core.over(b) || a.day - b.day); if (!l.length) return "";
    const tot = l.filter(r => !Core.over(r)).reduce((a, r) => a + r.amount / r.freq, 0);
    return `<section>${head(title, `<span class="b nw">${eur(tot, { r: 1 })} <span class="mut">/ mois</span></span>`)}${l.map(r => recLine(r)).join("")}</section>`;
  };
  const have = DB.rec.map(r => Core.norm(r.label)), tpl = TEMPLATES.map((x, i) => [x, i]).filter(([x]) => !have.includes(Core.norm(x.label)));
  return `<section><p class="mut" style="margin-bottom:12px">Ce qui tombe à date fixe s'enregistre tout seul et alimente la prévision.</p><div class="chips">${tpl.map(([x, i]) => `<button class="chip" data-a="tpl" data-v="${i}">${icon(x.type === "save" ? "piggy-bank" : catOf(x.cat).i, "s")}${x.label}</button>`).join("")}</div>
    <button class="btn" data-a="newRec" style="margin-top:14px">${icon("plus")}Ajouter un récurrent</button></section>${suggestBlock()}${grp("income", "Revenus")}${grp("expense", "Charges fixes")}${grp("save", "Épargne automatique")}`;
}

/* ============ PRÉVISIONS ============ */
const tableRows = s => [...(ui.past ? Core.history(DB, Core.addM(curM(), -12) < firstM() ? firstM() : Core.addM(curM(), -12), Core.addM(curM(), -1)) : pastRows(3)), ...s.rows];
function viewForecast() {
  const s = sim(), all = [...pastRows(3), ...s.rows];
  if (ui.pick && !all.some(r => r.m === ui.pick)) ui.pick = null;
  const key = ui.serie, v = r => key === "tot" ? r.end + r.endSav : r[key], p = all.find(r => r.m === ui.pick) || s.rows[s.rows.length - 1];
  const alt = altSim(), p2 = alt && !p.real ? alt.rows.find(r => r.m === p.m) : null;
  const name = { end: "Ton compte", endSav: "Ton épargne", tot: "Compte et épargne" }[key];
  const field = `<div class="field"><div class="in">${topbar("Prévisions")}${seg("fseg", "serie", [["end", "Compte"], ["endSav", "Épargne"], ["tot", "Total"]], key)}
    <div style="padding-top:14px"><span class="mut">${name} fin ${mLong(p.m)}${p.real ? "" : ", prévu"}</span>${p2 ? `<div class="duo" role="group" aria-label="Prévision de référence">${["habit", "budget"].map(b => `<button data-a="basis" data-v="${b}" aria-pressed="${b === DB.settings.basis}"><span><svg width="26" height="6" aria-hidden="true"><path d="M2 3H25" stroke="${LINE[b].c}" stroke-width="3" stroke-dasharray="${LINE[b].d}" stroke-linecap="${b === "habit" ? "round" : "butt"}"/></svg>${LINE[b].n}</span><b class="num m" style="color:${LINE[b].c}">${esc(eurT(v(b === DB.settings.basis ? p : p2), { r: 1 }))}</b></button>`).join("")}</div>` : `<div class="num xl m ${p.real ? "" : "p"}">${esc(eurT(v(p), { r: 1 }))}</div>`}</div></div>
    <div class="in" style="padding-inline:8px"><svg class="curve" data-curve data-h="210" role="img" aria-label="${name} : ${esc(eurT(v(p), { r: 1 }))} fin ${mLong(p.m)}"></svg></div></div>`;
  const low = DB.open == null ? `<button class="note" data-a="setBalance">${icon("wallet")}<span class="grow">Sans le solde de ton compte, la courbe part de zéro. Indiquer mon solde</span>${icon("chevron-right")}</button>`
    : s.startBal < 0 ? `<div class="note bad">${icon("triangle-alert")}<span>Tu es à découvert aujourd'hui (${eur(s.startBal, { r: 1 })}). Le plus bas prévu est ${eur(s.low.v, { r: 1 })} ${dRel(s.low.date)}.</span></div>`
    : s.low.v < 0 ? `<div class="note bad">${icon("triangle-alert")}<span>Ton compte passerait à découvert : ${eur(s.low.v, { r: 1 })} ${dRel(s.low.date)}. Décale une dépense ou réduis l'épargne ce mois-là.</span></div>`
      : `<div class="note" style="background:var(--soft);color:var(--ink)">${icon("check")}<span>Pas de découvert prévu. Point le plus bas : ${eur(s.low.v, { r: 1 })} ${dRel(s.low.date)}.</span></div>`;

  /* Le calcul, ligne par ligne, du solde du jour au solde prévu */
  const bud = DB.settings.basis === "budget", sumT = k => s.rows.reduce((a, r) => a + r.todo[k], 0), nm = Core.activeMonths(DB, today()).length;
  const C = (l, d, x, c, act) => Math.abs(x) < .5 ? "" : `<${act ? `button data-a="${act[0]}" data-v="${act[1]}"` : "div"} class="li" style="min-height:54px"><span class="dot" style="--c:${c}"></span><span class="grow"><span class="t" style="display:block;white-space:normal">${l}</span><span class="d">${d}</span></span><span class="a">${eur(x, { r: 1, s: 1 })}</span></${act ? "button" : "div"}>`;
  const N = normalMonth(s), recM = ty => ty === "save" ? N.sav : N.fix, varM = N.vari, incM = N.inc, savM = N.sav, left = N.left;
  const perM = x => `${eur(x, { r: 1 })} par mois`;
  const calc = `<section>${head(key === "end" ? "D'où vient ce chiffre" : "Ton compte, ligne par ligne")}
    <div class="li" style="min-height:48px"><span class="grow b">Sur ton compte aujourd'hui</span><span class="a ${s.startBal < 0 ? "neg" : ""}">${eur(s.startBal, { r: 1 })}</span></div>
    ${C("Revenus à venir", perM(incM), sumT("inc"), "var(--in)", ["openSeg", "rec"])}
    ${C("Récurrents à venir", perM(recM("expense")), -sumT("fix"), "var(--brand)", ["openSeg", "rec"])}
    ${C(bud ? "Reste de tes enveloppes" : "Dépenses courantes", bud ? `${perM(varM)}, une fois tes récurrents déduits` : `${perM(varM)}, ${nm === 1 ? "calculé sur un seul mois" : nm ? `moyenne de ${nm} mois` : "d'après tes enveloppes"}`, -sumT("vari"), "var(--out)", bud ? ["openSeg", "env"] : null)}
    ${C("Dépenses déjà prévues", "datées dans le futur", -sumT("plan"), "#8d6ad8", ["openSeg", "ops"])}
    ${C("Mis de côté", perM(savM), -sumT("sav"), "var(--sav)", ["go", "savings"])}
    <div class="li" style="min-height:54px;border-top:2px solid var(--ink)"><span class="grow b">Fin ${mLong(horizon())}</span><span class="a ${s.endBal < 0 ? "neg" : ""}" style="font-size:20px">${eur(s.endBal, { r: 1 })}</span></div>
    <p class="mut sm" style="margin-top:6px">Un mois normal, ${left >= 0 ? `il te reste ${eur(left, { r: 1 })}` : `il te manque ${eur(-left, { r: 1 })}`} une fois tout payé${savM > 0 ? " et l'épargne mise de côté" : ""}.${alt ? ` Touche « ${LINE[bud ? "habit" : "budget"].n} » en haut pour voir l'autre calcul.` : ""}</p></section>`;
  let gap = Object.keys(DB.budgets).length ? "" : `<button class="note" data-a="allBudgets" style="margin-top:12px">${icon("wallet")}<span class="grow">Définis tes enveloppes pour voir aussi la courbe de ton budget alloué</span>${icon("chevron-right")}</button>`;
  gap += Core.outliers(DB, today()).map(t => `<div class="note" style="margin-top:12px;flex-wrap:wrap">${icon("lightbulb")}<span class="grow">${esc(txTitle(t))}, ${eur(t.amount)} : une dépense unique ? ${nm === 1 ? "Elle est comptée tous les mois dans ton rythme moyen." : "Elle gonfle ton rythme moyen."}</span><span class="acts" style="width:100%"><button class="btn t" data-a="outYes" data-v="${esc(t.id)}">Oui, unique</button><button class="btn g t" data-a="outNo" data-v="${esc(t.id)}">Non, habituelle</button></span></div>`).join("");

  const det = ui.pick ? p : s.rows[0], L = (l, x, c) => Math.abs(x) >= .5 ? `<div class="li" style="min-height:44px;padding:4px 0"><span class="dot" style="--c:${c}"></span><span class="grow">${l}</span><span class="a">${eur(x, { r: 1, s: 1 })}</span></div>` : "";
  const detail = `<section>${head(cap(mLong(det.m)), link("openMonth", det.m, "Opérations"))}${L("Revenus", det.inc, "var(--in)")}${L("Charges fixes", -det.fix, "var(--brand)")}${L(det.real ? "Dépenses courantes" : "Dépenses courantes estimées", -det.vari, "var(--out)")}${L("Exceptionnel et prévu", -det.plan, "#8d6ad8")}${L("Mis de côté", -det.sav, "var(--sav)")}
    <div class="li" style="min-height:44px"><span class="grow b">Solde en fin de mois</span><span class="a ${det.end < 0 ? "neg" : ""}">${eur(det.end, { r: 1 })}</span></div>
    <button class="btn g" data-a="planFor" data-v="${det.m}" style="margin-top:8px">${icon("calendar-clock")}Prévoir une dépense</button></section>`;

  const wi = `<section>${head("Et si tu dépensais autrement ?")}<p class="mut" style="margin:-6px 0 12px">Change une dépense et regarde l'effet sur le mois, l'année et ton compte.</p><button class="btn" data-a="go" data-v="simu">${icon("sliders")}Ajuster mes dépenses</button></section>`;

  const src = { manuel: "fixé par toi", enveloppe: "selon l'enveloppe", habitude: "selon ton rythme moyen" };
  const est = expCats().map(k => ({ k, e: s.exp[k.id] })).sort((a, b) => b.e.v - a.e.v), ei = INCOME_CATS.map(k => ({ k, e: s.inc[k.id] })).filter(x => x.e.v > 0);
  const n = Core.activeMonths(DB, today()).length;
  const hyp = `<section>${head("Dépenses estimées", `<span class="b nw">${eur(est.reduce((a, x) => a + x.e.v, 0), { r: 1 })} <span class="mut">/ mois</span></span>`)}
    ${seg("seg", "basis", [["habit", "Rythme moyen"], ["budget", "Budget alloué"]], DB.settings.basis)}
    <p class="mut sm" style="margin:10px 0 4px">${DB.settings.basis === "habit" ? (n ? `Moyenne de ${n === 1 ? "ton dernier mois complet" : `tes ${n} derniers mois saisis`}, sans les récurrents ni l'exceptionnel.` : "Pas encore un mois complet de saisie : l'estimation s'affinera toute seule.") : "Tu dépenses exactement tes enveloppes. Les catégories sans enveloppe suivent ton rythme moyen."} Touche une ligne pour la corriger.</p>
    ${[...ei, ...est].map(x => `<button class="li" data-a="${DB.settings.basis === "budget" && x.e.src === "enveloppe" ? "editBudget" : "editEst"}" data-v="${x.k.id}" style="min-height:52px">${tile(x.k)}<span class="grow"><span class="t" style="display:block">${esc(x.k.n)}</span><span class="d">${src[x.e.src]}</span></span><span class="a">${eur(x.e.v, { r: 1 })}</span></button>`).join("")}</section>`;

  const rows = tableRows(s);
  const tab = `<section>${head("Mois par mois", `<button class="link" data-a="past">${ui.past ? "Réduire" : "12 mois passés"}</button>`)}
    <div class="lg" style="margin-bottom:8px"><span><i class="dot" style="--c:var(--in)"></i>Entrées</span><span><i class="dot" style="--c:var(--out)"></i>Sorties</span><span><i class="dot" style="--c:var(--sun);border-radius:50%"></i>Prévu (barres claires)</span></div>
    <svg class="bars" data-bars role="img" aria-label="Entrées et sorties par mois, détaillées dans le tableau"></svg>
    <table style="margin-top:8px"><thead><tr><th>Mois</th><th>Entrées</th><th>Sorties</th><th>Épargne</th><th>Solde</th></tr></thead><tbody>${rows.map(r => `<tr class="${r.real ? "" : "f"} ${r.m === ui.pick ? "on" : ""}" data-a="pick" data-v="${r.m}"><td>${cap(mShort(r.m))}${r.m.slice(0, 4) !== today().slice(0, 4) ? " " + r.m.slice(2, 4) : ""}</td>${[r.inc, r.out, r.sav, r.end].map((x, i) => `<td class="${i === 3 && x < 0 ? "neg" : ""}"><span class="m">${esc(eurT(x, { r: 1, nu: 1 }))}</span></td>`).join("")}</tr>`).join("")}</tbody></table></section>`;
  return field + `<div class="in"><div style="padding:16px 0 4px">${seg("seg", "horizon", [["year", "Jusqu'à fin " + today().slice(0, 4)], ["12", "12 mois glissants"]], ui.horizon)}</div><div style="padding-top:12px">${low}${doubleNotes()}</div>${lateNote()}${gap}${calc}${detail}${wi}${tab}${hyp}</div>`;
}
/* Récurrents comptés plusieurs fois ce mois-ci */
function doubleNotes() {
  const t = today();
  return Core.doubles(DB, t).map((x, n) => {
    const g = DB.goals.find(g => g.id === x.r.goal), name = x.r.label || (g ? g.name : catOf(x.r.cat).n);
    return `<div class="note bad" style="flex-wrap:wrap">${icon("repeat")}<span class="grow">${esc(name)}, ${eur(x.r.amount)} : compté ${x.items.length} fois en ${mName(curM())}. Laquelle garder ?</span><span class="acts" style="width:100%">${x.items.map((d, i) => `<button class="btn g t" data-a="dblKeep" data-v="${n}" data-i="${i}">${d.date <= t ? "Payé" : "Prévu"} ${dRel(d.date).replace("le ", "le ")}</button>`).join("")}<button class="btn g t" data-a="dblOk" data-v="${esc(x.r.id)}">Les ${x.items.length}</button></span></div>`;
  }).join("");
}
/* Récurrents oubliés ce mois-ci */
function lateNote() {
  const l = Core.lateStart(DB, today()); if (!l.length) return "";
  const a = mName(curM()), b = mName(Core.addM(curM(), 1));
  return `<button class="note" data-a="late" style="margin-top:8px">${icon("calendar-clock")}<span class="grow">${l.length === 1 ? "1 récurrent ne commence" : l.length + " récurrents ne commencent"} qu'en ${b} : ${a} est donc incomplet. Vérifier</span>${icon("chevron-right")}</button>`;
}
function sheetLate() {
  const l = Core.lateStart(DB, today()), t = today(), m = curM();
  openSheet(`À compter aussi en ${mName(m)} ?`, `<p class="mut">Coche ce que tu paies encore ce mois-ci. Laisse décoché ce qui est déjà payé, ou qui commence vraiment en ${mName(Core.addM(m, 1))}.</p>
    ${l.map(r => { const d = Core.atDay(m, r.day); return `<label class="li">${tile(r.type === "save" ? SAVE_CAT : catOf(r.cat))}<span class="grow"><span class="t" style="display:block">${esc(r.label || catOf(r.cat).n)}</span><span class="d">${d <= t ? "sera enregistré comme payé " + dRel(d) : "prévu " + dRel(d)}</span></span><span class="a">${eur(r.amount)}</span><input type="checkbox" data-late="${esc(r.id)}" ${r.type === "expense" && d > t ? "checked" : ""} style="width:24px;height:24px;accent-color:var(--brand);flex:none"></label>`; }).join("")}`, `<button class="btn" data-a="saveLate">Valider</button>`);
}
/* ============ BILAN DU MOIS ET DE L'ANNÉE ============ */
const yearNow = () => today().slice(0, 4);
const yearSim = (db = DB, o = {}) => Core.simulate(db, { today: today(), end: yearNow() + "-12", expCats: expCats().map(c => c.id), incCats: INCOME_CATS.map(c => c.id), ...o });
function yearRows(s) { const jan = yearNow() + "-01", from = firstM() > jan ? firstM() : jan; return [...(from < curM() ? Core.history(DB, from, Core.addM(curM(), -1)) : []), ...s.rows]; }
const signed = (n, big) => `<span class="m nw ${n < -.5 ? "neg" : n > .5 ? "pos" : ""} ${big || ""}">${esc(eurT(n, { r: 1, s: 1 }))}</span>`;
/* Un mois normal : revenus, récurrents, dépenses courantes, épargne */
function normalMonth(s, db = DB) {
  const rec = ty => db.rec.filter(r => r.type === ty && !Core.over(r)).reduce((a, r) => a + r.amount / r.freq, 0);
  const o = { inc: rec("income") + INCOME_CATS.reduce((a, k) => a + s.inc[k.id].v, 0), fix: rec("expense"), vari: expCats().reduce((a, k) => a + s.exp[k.id].v, 0), sav: rec("save") };
  o.left = o.inc - o.fix - o.vari - o.sav; return o;
}
function bilanBlock(s, has) {
  const y = yearSim(), year = yearRows(y), past = firstM() < curM() ? Core.history(DB, firstM(), Core.addM(curM(), -1)) : [], all = [...past, ...y.rows], P = s.pay;
  if (!year.some(r => r.inc || r.out || r.sav)) return "";
  if (!all.some(r => r.m === ui.bm)) ui.bm = curM();
  const r = all.find(x => x.m === ui.bm), i = all.indexOf(r), M = Core.bilan([r]), Y = Core.bilan(year), end = year[year.length - 1], before = Core.r2(r.end - M.net);
  const line = (l, a, b, c) => `<tr><td>${l}</td><td>${eur(a, { r: 1 })}</td><td style="font-weight:600">${eur(b, { r: 1 })}</td></tr>`;
  const nav = (d, ic, l) => `<button class="ib" data-a="bm" data-v="${d}" aria-label="${l}" ${all[i + d] ? "" : "disabled"}>${icon(ic)}</button>`;
  const note = has && M.net > 0 && r.end < -.5 ? `<div class="note" style="margin-top:12px;flex-wrap:wrap">${icon("lightbulb")}<span class="grow">${cap(mName(r.m))} est positif, mais ton compte finit à ${eur(r.end, { r: 1 })} parce qu'il partait de ${eur(before, { r: 1 })} avant ce mois. Si ce départ te paraît faux, c'est souvent qu'un salaire noté n'est pas encore arrivé à la banque.</span><span class="acts" style="width:100%"><button class="btn g t" data-a="setBalance">Ajuster le solde</button></span></div>` : "";
  const pay = has ? `<p class="mut sm" style="margin-top:12px">${P.date ? `Ton prochain revenu arrive ${dRel(P.date)}. ` : ""}${P.free >= 0 ? `D'ici là, tu peux encore dépenser <b>${eur(P.free, { r: 1 })}</b>, soit ${eur(Math.floor(P.free / P.days), { r: 1 })} par jour.` : `D'ici là, une fois tes factures payées, ton compte sera à <b class="neg">${eur(P.free, { r: 1 })}</b>, avant même tes dépenses courantes.`}</p>` : "";
  return `<section>${head("Ton bilan")}
    <div class="bil"><div><div class="bm">${nav(-1, "chevron-left", "Mois précédent")}<b>${cap(mName(r.m))}</b>${nav(1, "chevron-right", "Mois suivant")}</div>${signed(M.net, "num")}<span class="mut sm">${r.real ? "réel" : r.m === curM() ? "réel et prévu" : "prévu"}</span></div>
      <div><div class="bm"><b>Année ${yearNow()}</b></div>${signed(Y.net, "num")}<span class="mut sm">${year[0].m.slice(5) === "01" ? "de janvier" : esc(de(mName(year[0].m)))} à décembre</span></div></div>
    <table style="margin-top:10px"><thead><tr><th></th><th>${cap(mShort(r.m))}</th><th>${yearNow()}</th></tr></thead><tbody>${line("Revenus", M.inc, Y.inc)}${line("Dépenses", -M.out, -Y.out)}${line("Mis de côté", -M.sav, -Y.sav)}${has ? line("Compte à la fin", r.end, end.end) : ""}</tbody></table>
    ${note}${pay}<button class="btn" data-a="go" data-v="simu" style="margin-top:14px">${icon("sliders")}Ajuster mes dépenses</button></section>`;
}

/* ============ SIMULATEUR D'AJUSTEMENT ============ (rien n'est enregistré avant « Appliquer ») */
const stepOf = v => v < 100 ? 5 : v < 500 ? 10 : v < 1000 ? 25 : 50;
function simItems() {
  const s = yearSim(), out = [];
  expCats().forEach(k => { if (s.exp[k.id].v >= 1) out.push({ id: "v:" + k.id, g: "vari", c: k, n: k.n, d: "par mois", v: s.exp[k.id].v, src: s.exp[k.id].src }); });
  const fr = { 1: "par mois", 2: "tous les 2 mois", 3: "par trimestre", 6: "tous les 6 mois", 12: "par an" };
  const recs = DB.rec.filter(r => r.type !== "income" && !Core.over(r)).sort((a, b) => b.amount / b.freq - a.amount / a.freq);
  recs.forEach(r => out.push({ id: "r:" + r.id, g: r.type === "save" ? "save" : "fix", c: r.type === "save" ? SAVE_CAT : catOf(r.cat), n: txTitle(r), d: fr[r.freq], v: r.amount }));
  if (!recs.some(r => r.type === "save")) out.push({ id: "s:new", g: "save", c: SAVE_CAT, n: "Épargne", d: "par mois", v: 0 });
  return out;
}
/* Copie de la base avec les réglages du simulateur */
function simDB() {
  const db = JSON.parse(JSON.stringify(DB)), vari = {};
  for (const id in ui.adj) {
    const v = ui.adj[id], k = id.slice(2);
    if (id[0] === "v") vari[k] = v;
    else if (id[0] === "r") { const r = db.rec.find(r => r.id === k); if (r) r.amount = v; }
    else if (v > 0) db.rec.push({ id: Core.uid(), type: "save", cat: "save", goal: (db.goals[0] || {}).id, label: "Épargne", amount: v, freq: 1, day: 5, next: nextDay(5), end: null, auto: true });
  }
  /* les dépenses courantes non réglées gardent leur montant, même si un récurrent de la même catégorie change */
  simItems().forEach(x => { if (x.g === "vari" && vari[x.id.slice(2)] == null) vari[x.id.slice(2)] = x.v; });
  expCats().forEach(k => { if (vari[k.id] == null) vari[k.id] = 0; });
  return { db, vari };
}
const upFrom = rows => { let i = rows.length - 1; if (rows[i].end < -.5) return null; while (i > 0 && rows[i - 1].end >= -.5) i--; return i; };
function simRes() {
  const a = yearSim(), { db, vari } = simDB(), b = yearSim(db, { vari }), on = Object.keys(ui.adj).length;
  const box = (l, x, y) => `<div><span class="mut">${l}</span><b class="num m ${y < -.5 ? "low" : ""}">${esc(eurT(y, { r: 1, s: l[0] !== "C" }))}</b><span class="dl m">${Math.abs(y - x) >= .5 ? esc(eurT(y - x, { r: 1, s: 1 })) : on ? "inchangé" : "actuel"}</span></div>`;
  const ia = upFrom(a.rows), ib = upFrom(b.rows), say = i => i === null ? "à découvert fin décembre" : i === 0 ? "sans découvert en fin de mois" : `au-dessus de zéro dès fin ${mName(b.rows[i].m)}`;
  return `<div class="res">${box("Mois normal", normalMonth(a).left, normalMonth(b, db).left)}${box("Année " + yearNow(), Core.bilan(yearRows(a)).net, Core.bilan(yearRows(b)).net)}${box("Compte fin déc.", a.endBal, b.endBal)}</div>
    ${DB.open != null ? `<p class="sm" style="padding-top:8px">Ton compte : ${say(ib)}${on && ia !== ib ? ` <span class="mut">(avant : ${say(ia)})</span>` : ""}.</p>` : ""}`;
}
const simDelta = x => { const v = ui.adj[x.id], d = v == null ? 0 : v - x.v; return Math.abs(d) < .005 ? x.d : `${x.d}, <b class="${(x.g === "save" ? d > 0 : d < 0) ? "pos" : "neg"}">${esc(eurT(d, { s: 1 }))}</b>`; };
function viewSimu() {
  const it = simItems(), on = Object.keys(ui.adj).length;
  const row = x => `<div class="li adj"><span class="grow"><span class="t" style="display:block">${esc(x.n)}</span><span class="d" id="d-${esc(x.id)}">${simDelta(x)}</span></span>
    <button class="stp" data-a="simStep" data-v="${esc(x.id)}" data-d="-1" aria-label="Baisser ${esc(x.n)}">−</button><input class="inp" id="a-${esc(x.id)}" data-sim="${esc(x.id)}" inputmode="decimal" autocomplete="off" aria-label="${esc(x.n)}, montant" value="${esc(amtStr(ui.adj[x.id] == null ? x.v : ui.adj[x.id]))}"><button class="stp" data-a="simStep" data-v="${esc(x.id)}" data-d="1" aria-label="Augmenter ${esc(x.n)}">+</button></div>`;
  const grp = (g, t, p) => { const l = it.filter(x => x.g === g); return l.length ? `<section>${head(t)}<p class="mut sm" style="margin:-8px 0 4px">${p}</p>${l.map(row).join("")}</section>` : ""; };
  return `<div class="field stick"><div class="in"><div class="top"><div class="row" style="gap:2px"><button class="ib" data-a="go" data-v="home" aria-label="Retour à l'accueil" style="margin-left:-12px">${icon("chevron-left")}</button><h1>Ajuster mes dépenses</h1></div></div><div id="sim-res">${simRes()}</div></div></div>
    <div class="in"><div class="chips" style="padding-top:16px"><button class="chip" data-a="simCut">−10 % sur le courant</button><button class="chip" data-a="simReset">Remettre à zéro</button></div>
    ${grp("vari", "Dépenses courantes", DB.settings.basis === "budget" ? "D'après tes enveloppes, une fois les récurrents déduits." : "D'après ton rythme moyen.")}${grp("fix", "Récurrents", "Le changement s'applique à partir de la prochaine échéance.")}${grp("save", "Épargne", "Baisser l'épargne remonte ton compte, mais tu mets moins de côté.")}
    <section><button class="btn" id="sim-ok" data-a="simApply" ${on ? "" : "disabled"}>Appliquer à mon budget</button><p class="mut sm" style="margin-top:10px">Tant que tu n'appliques pas, rien ne change dans ton budget.</p></section></div>`;
}
function simSet(id, v, typing) {
  const x = simItems().find(i => i.id === id); if (!x) return;
  v = Core.r2(Math.max(0, v)); if (Math.abs(v - x.v) < .005) delete ui.adj[id]; else ui.adj[id] = v;
  if (!typing) $("a-" + id).value = amtStr(v);
  $("d-" + id).innerHTML = simDelta(x); $("sim-res").innerHTML = simRes(); $("sim-ok").disabled = !Object.keys(ui.adj).length;
}
function simApply() {
  const snap = JSON.stringify(DB), it = simItems(), n = Object.keys(ui.adj).length, touched = new Set(); if (!n) return;
  for (const id in ui.adj) if (id[0] === "r") { const r = DB.rec.find(r => r.id === id.slice(2)); if (r) { r.amount = ui.adj[id]; if (r.type === "expense") touched.add(r.cat); } }
  DB.rec = DB.rec.filter(r => r.amount > 0);
  if (ui.adj["s:new"] > 0) { E = { goal: DB.goals[0] ? DB.goals[0].id : null }; DB.rec.push({ id: Core.uid(), type: "save", cat: "save", goal: goalForSave(), label: "Épargne", amount: ui.adj["s:new"], freq: 1, day: 5, next: nextDay(5), end: null, auto: true }); }
  expCats().forEach(k => {
    const x = it.find(i => i.id === "v:" + k.id), v = ui.adj["v:" + k.id]; if (v == null && !(touched.has(k.id) && DB.budgets[k.id] && DB.settings.basis === "budget")) return;
    const val = v == null ? (x ? x.v : 0) : v;
    if (DB.settings.basis === "budget" && DB.budgets[k.id]) { const e = Core.r2(val + Core.fixedOf(DB, k.id)); if (e > 0) DB.budgets[k.id] = e; else { delete DB.budgets[k.id]; DB.est[k.id] = 0; } }
    else DB.est[k.id] = val;
  });
  ui.adj = {}; save(); go("home"); toast(`${n} ajustement${n > 1 ? "s" : ""} appliqué${n > 1 ? "s" : ""}`, snap);
}

/* ============ ÉPARGNE ============ */
function viewSavings() {
  const s = sim(), t = today(), h = horizon();
  const field = `<div class="field"><div class="in">${topbar("Épargne")}<div class="ends" style="padding:8px 0 16px"><div><span class="mut">De côté aujourd'hui</span><span class="num m">${esc(eurT(s.startSav, { r: 1 }))}</span></div><div><span class="mut">Prévu fin ${mName(h)}</span><span class="num p m">${esc(eurT(s.endSav, { r: 1 }))}</span></div></div>
    <div style="padding-bottom:16px">${seg("fseg", "sseg", [["goals", "Objectifs"], ["sim", "Simulateur"], ["guide", "Guide"]], ui.sseg)}</div></div></div>`;
  return field + `<div class="in">${ui.sseg === "goals" ? segGoals(s, t, h) : ui.sseg === "sim" ? segSim() : segGuide()}</div>`;
}
function segGoals(s, t, h) {
  const g = DB.goals.map(g => {
    const p = Core.goalPlan(DB, g, t, h), ref = g.target || Math.max(p.atEnd, p.now, 1), w = Math.max(0, Math.min(100, p.now / ref * 100)), f = Math.max(0, Math.min(100 - w, (p.atEnd - p.now) / ref * 100)), done = g.target && p.now >= g.target;
    let info;
    if (done) info = `<b class="pos">Objectif atteint</b>`;
    else if (g.target && p.eta) info = `Atteint en ${mLong(p.eta.slice(0, 7))}${p.monthly ? ` avec ${eur(p.monthly, { r: 1 })} par mois` : ""}`;
    else if (p.monthly) info = `${eur(p.monthly, { r: 1 })} par mois, ${eur(p.atEnd, { r: 1 })} fin ${mName(h)}`;
    else info = g.target ? `Reste ${eur(g.target - p.now, { r: 1 })}. Aucun versement prévu` : "Aucun versement prévu";
    const late = !done && g.due && (!p.eta || p.eta.slice(0, 7) > g.due) ? `<p class="sm" style="margin-top:6px"><span class="prev">À ajuster</span> ${g.due > curM() ? `Il faut ${eur(p.need, { r: 1 })} par mois pour y être en ${mLong(g.due)}.` : `L'échéance de ${mLong(g.due)} est arrivée.`}</p>` : "";
    return `<section><div class="row"><span class="tile" style="--c:var(--sav)">${icon(g.icon)}</span><div class="grow"><h2>${esc(g.name)}</h2></div><button class="ib" data-a="editGoal" data-v="${esc(g.id)}" aria-label="Modifier ${esc(g.name)}" style="margin-right:-10px">${icon("pencil")}</button></div>
      <div class="row sp" style="align-items:baseline"><span style="font-size:24px;font-weight:800">${eur(p.now)}</span>${g.target ? `<span class="mut">sur ${eur(g.target)}</span>` : ""}</div>
      <div class="bar" style="height:14px;margin:6px 0 8px"><i style="--c:var(--sav);width:${w}%"></i><i class="fut" style="width:${f}%"></i></div><p class="sm mut">${info}</p>${late}
      <div class="acts" style="margin-top:12px"><button class="btn t" data-a="goalIn" data-v="${esc(g.id)}">Verser</button><button class="btn g t" data-a="goalOut" data-v="${esc(g.id)}">Retirer</button></div></section>`;
  }).join("");
  const empty = `<section><h2>Mets de côté sans y penser</h2><p class="mut" style="margin:6px 0 14px">Crée un objectif, choisis un versement mensuel : il part tout seul et la prévision en tient compte.</p><button class="btn" data-a="editGoal">${icon("plus")}Créer un objectif</button></section>`;

  /* Coussin de sécurité et 50/30/20, sur les 3 derniers mois complets avec des revenus */
  const ms = Core.range(Core.addM(curM(), -12), Core.addM(curM(), -1)).reverse().map(m => [m, Core.monthReal(DB, m)]).filter(x => x[1].inc > 0 && x[1].fix + x[1].vari > 0).slice(0, 3);
  let extra = "";
  if (ms.length) {
    const avg = ms.reduce((a, x) => a + x[1].fix + x[1].vari, 0) / ms.length, cov = s.startSav / avg, inc = ms.reduce((a, x) => a + x[1].inc, 0), sav = ms.reduce((a, x) => a + x[1].sav, 0);
    const k = { 0: 0, 1: 0 }, set = new Set(ms.map(x => x[0]));
    DB.tx.forEach(x => { if (x.type === "expense" && set.has(Core.ymOf(x.date))) k[catOf(x.cat).k || 0] += x.amount; });
    const r = (l, d, v, goal, c) => { const pc = Math.round(v / inc * 100); return `<div style="margin-top:14px"><div class="row sp"><span><b>${l}</b> <span class="mut sm">${d}</span></span><b class="nw">${pc} %<span class="mut"> / ${goal}</span></b></div><div class="bar" style="margin-top:6px;overflow:visible"><i style="--c:${c};width:${Math.max(0, Math.min(100, pc))}%;border-radius:5px"></i><i style="position:absolute;left:${goal}%;top:-4px;width:3px;height:18px;background:var(--ink);border-radius:2px"></i></div></div>`; };
    extra = `<section>${head("Coussin de sécurité")}<p><b style="font-size:24px">${cov.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} mois</b> de dépenses couverts par ton épargne.</p><p class="mut sm" style="margin-top:4px">${cov < 3 ? `Le repère courant est de 3 à 6 mois. Il manque ${eur(avg * 3 - s.startSav, { r: 1 })} pour arriver à 3.` : "Tu es au-dessus du repère courant de 3 mois."}</p></section>
    <section>${head("Ta répartition 50/30/20")}<p class="mut sm" style="margin-top:-8px">${ms.length > 1 ? `Tes ${ms.length} derniers mois complets` : "Ton dernier mois complet"}, en part des revenus. Le trait marque le repère.</p>${r("Besoins", "logement, courses, santé", k[0], 50, "var(--brand)")}${r("Envies", "sorties, shopping, abonnements", k[1], 30, "var(--out)")}${r("Épargne", "mis de côté", sav, 20, "var(--sav)")}</section>`;
  }
  return DB.goals.length ? g + `<section><button class="btn g" data-a="editGoal">${icon("plus")}Nouvel objectif</button></section>` + extra : empty + extra;
}
function segSim() {
  const c = ui.ci;
  return `<section>${head("Intérêts composés")}<p class="mut sm" style="margin-top:-8px">Ce que devient un versement régulier laissé placé.</p>
    ${fl("Versement par mois", money("ci-m", c.m))}<div class="two">${fl("Durée en années", `<input class="inp" id="ci-y" inputmode="numeric" value="${c.y}">`)}${fl("Rendement par an (%)", `<input class="inp" id="ci-r" inputmode="decimal" value="${String(c.r).replace(".", ",")}">`)}</div><div id="ci">${ciHtml()}</div></section>`;
}
function ciHtml() {
  const { m, y, r } = ui.ci, n = Math.min(80, Math.max(0, y)) * 12, mr = r / 1200, fv = mr ? m * ((1 + mr) ** n - 1) / mr : m * n, put = m * n, w = fv > 0 ? Math.min(100, put / fv * 100) : 0;
  return `<div style="margin-top:20px"><span class="mut">Au bout de ${y} ans</span><div class="num xl">${eur(fv, { r: 1 })}</div><div class="bar split" style="margin:10px 0"><i style="--c:var(--sav);width:${w}%"></i><i style="--c:var(--in);width:${100 - w}%"></i></div>
    <div class="keys"><div><span class="dot" style="--c:var(--sav)"></span>Versé<b>${eur(put, { r: 1 })}</b></div><div><span class="dot" style="--c:var(--in)"></span>Intérêts<b>${eur(fv - put, { r: 1 })}</b></div></div><p class="mut sm" style="margin-top:10px">Rendement supposé constant, avant impôts, frais et inflation. Un placement réel peut baisser.</p></div>`;
}
function segGuide() {
  const risk = (n, d, a) => `<div style="margin-top:16px"><div class="row sp"><b>${n}</b><span class="mut sm">${d}</span></div><div class="risk">${a.map((v, i) => `<div style="width:${v}%;background:${["var(--in)", "var(--sav)", "var(--out)"][i]}"></div>`).join("")}</div><p class="sm mut">Livrets et fonds euros ${a[0]} %, obligations ${a[1]} %, actions ${a[2]} %</p></div>`;
  return `<section class="prose">${head("Avant d'investir")}<p><b>Un fonds d'urgence d'abord.</b> Garde 3 à 6 mois de dépenses sur un livret disponible.</p><p><b>Puis les dettes coûteuses.</b> Rembourser un crédit conso à 15 % rapporte plus que la plupart des placements.</p><p><b>Ensuite le long terme.</b> Plus l'horizon est long, plus les variations ont le temps de se lisser.</p></section>
  <section>${head("Trois profils de répartition")}${risk("Prudent", "sécurité d'abord", [70, 20, 10])}${risk("Équilibré", "croissance modérée", [40, 25, 35])}${risk("Dynamique", "long terme", [15, 20, 65])}</section>
  <section class="prose">${head("Les enveloppes en France")}<p><b>Livret A et LDDS.</b> Sans risque, disponibles, sans impôt. Adaptés au fonds d'urgence.</p><p><b>Assurance-vie.</b> Souple, fiscalité plus douce après 8 ans. Fonds euros (sécurisé) ou unités de compte (risqué).</p><p><b>PEA.</b> Actions européennes. Gains exonérés d'impôt sur le revenu après 5 ans, hors prélèvements sociaux.</p><p><b>ETF.</b> Paniers d'actions diversifiés à frais réduits, à loger dans un PEA ou une assurance-vie.</p></section>
  <section class="prose">${head("À éviter")}<p>Les gains rapides ou garantis élevés : c'est une arnaque.</p><p>Placer de l'argent dont tu auras besoin bientôt, ou tout au même endroit.</p><p>Les frais élevés, et les décisions prises sous le coup de l'émotion.</p><p class="sm">Contenu éducatif, pas un conseil financier personnalisé.</p></section>`;
}

/* ============ RÉGLAGES ============ */
let persist = "";
function viewSettings() {
  const b = Core.balanceAt(DB, today()), cu = ["€", "$", "£", "CHF", "MAD", "DA", "TND", "FCFA", "DJF"];
  if (!cu.includes(cur())) cu.push(cur());
  const row = (a, i, l, d, c = "") => `<button class="li" data-a="${a}"><span class="tile" style="--c:var(${c ? "--bad" : "--brand"})">${icon(i)}</span><span class="grow"><span class="t ${c}" style="display:block">${l}</span><span class="d">${d}</span></span>${icon("chevron-right")}</button>`;
  return `<div class="field"><div class="in">${topbar("Réglages")}<div style="height:8px"></div></div></div><div class="in">
    <section>${head("Ton compte")}${row("setBalance", "wallet", "Ajuster le solde", DB.open == null ? "Pas encore renseigné" : `Actuellement ${eurT(b)}`)}${row("allBudgets", "coins", "Enveloppes mensuelles", `${Object.keys(DB.budgets).length} définie(s)`)}${row("newCat", "plus", "Créer une catégorie", DB.cats.length ? `${DB.cats.length} personnalisée(s)` : "Famille, sport, animaux…")}
      ${DB.cats.map(c => `<button class="li" data-a="newCat" data-v="${esc(c.id)}">${tile(catOf(c.id))}<span class="grow t">${esc(c.n)}</span>${icon("pencil")}</button>`).join("")}</section>
    <section>${head("Affichage")}${seg("seg", "theme", [["auto", "Auto"], ["light", "Clair"], ["dark", "Sombre"]], DB.settings.theme)}${fl("Devise", `<select class="inp" id="s-cur">${cu.map(x => `<option ${x === cur() ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>`)}</section>
    <section>${head("Tes données")}<p class="mut sm" style="margin:-8px 0 6px">Elles restent sur cet appareil. Exporte une sauvegarde de temps en temps, et avant de changer de téléphone.</p>
      ${row("exportJSON", "download", "Exporter une sauvegarde", DB.settings.lastExport ? "Dernière : " + dYear(DB.settings.lastExport) : "Jamais faite")}${row("importJSON", "upload", "Importer une sauvegarde", "Remplace les données actuelles")}${row("exportCSV", "download", "Exporter en CSV", "Pour Excel ou LibreOffice")}${row("wipe", "trash-2", "Tout effacer", "Opérations, enveloppes, objectifs", "neg")}</section>
    <section><p class="mut sm">Mes Finances 3, ${DB.tx.length} opérations. ${persist}</p></section></div>`;
}

/* ============ SAISIE D'UNE OPÉRATION ============ */
let E = null;
const FREQ = [[0, "Une seule fois"], [1, "Chaque mois"], [2, "Tous les 2 mois"], [3, "Chaque trimestre"], [6, "Tous les 6 mois"], [12, "Chaque année"]];
function openEntry(o) {
  E = Object.assign({ mode: "tx", id: null, type: "expense", amt: "", cat: null, touched: false, goal: null, neg: false, label: "", date: today(), freq: 0, auto: true, end: "", x: false, xt: false, fresh: false }, o);
  if (!E.cat) E.cat = E.type === "income" ? "salaire" : E.type === "save" ? "save" : "alim";
  if (E.type === "save" && !E.goal) E.goal = DB.goals[0] ? DB.goals[0].id : "";
  drawEntry(); const d = $("sheet"); if (!d.open) d.showModal(); $("e-amt").focus();
}
const amtStr = n => String(Core.r2(Math.abs(n))).replace(".", ",");
function drawEntry() {
  const d = $("sheet"), edit = E.id || E.mode === "rec", cats = E.type === "income" ? INCOME_CATS : expCats(), t = today(), y = Core.addD(t, -1);
  const fr = !edit && !E.confirm && E.type !== "save" ? Core.frequent(DB, t, E.type) : [];
  const title = E.confirm ? "Confirmer l'opération" : E.mode === "rec" ? (E.id ? "Modifier le récurrent" : "Nouveau récurrent") : E.id ? "Modifier l'opération" : "";
  const catGrid = E.type === "save" ? `<div class="chips" style="margin-top:8px">${DB.goals.map(g => `<button type="button" class="chip" data-a="eGoal" data-v="${esc(g.id)}" aria-pressed="${g.id === E.goal}">${icon(g.icon, "s")}${esc(g.name)}</button>`).join("") || `<span class="mut">Ira dans « Épargne libre »</span>`}</div>
      ${E.mode === "tx" ? `<div style="margin-top:10px">${seg("seg", "eNeg", [["in", "Verser"], ["out", "Retirer"]], E.neg ? "out" : "in")}</div>` : ""}`
    : `<div class="cats">${cats.map(c => `<button type="button" data-a="eCat" data-v="${esc(c.id)}" aria-pressed="${c.id === E.cat}" style="--c:${c.c}">${tile(c)}<span>${esc(c.n)}</span></button>`).join("")}${E.type === "expense" ? `<button type="button" data-a="eNewCat"><span class="tile">${icon("plus")}</span><span>Créer</span></button>` : ""}</div>`;
  const labels = [...new Set(DB.tx.filter(x => x.type === E.type && x.label).map(x => x.label))].slice(-60);
  d.innerHTML = `<div class="sh" ${title ? "" : `style="padding-left:18px"`}>${title ? `<h2>${title}</h2>` : `<div class="grow">${seg("seg", "eType", [["expense", "Dépense"], ["income", "Revenu"], ["save", "Épargne"]], E.type)}</div>`}<button class="ib" data-a="close" aria-label="Fermer">${icon("x")}</button></div>
  <div class="sb">${title && E.mode === "rec" ? seg("seg", "eType", [["expense", "Dépense"], ["income", "Revenu"], ["save", "Épargne"]], E.type) : ""}
    <label class="amt"><input id="e-amt" inputmode="none" autocomplete="off" placeholder="0" aria-label="Montant" value="${esc(E.amt)}" style="width:${Math.max(1, E.amt.length)}ch"><em>${esc(cur())}</em></label>
    ${fr.length ? `<div class="chips">${fr.map((f, i) => `<button type="button" class="chip" data-a="eQuick" data-v="${i}">${icon(catOf(f.cat).i, "s")}${esc(f.label)} <b>${eurT(f.amount)}</b></button>`).join("")}</div>` : ""}
    ${catGrid}
    <div class="two" style="margin-top:12px"><input class="inp" id="e-label" list="e-labels" autocomplete="off" maxlength="60" placeholder="Libellé" aria-label="Libellé" value="${esc(E.label)}"><datalist id="e-labels">${labels.map(l => `<option value="${esc(l)}">`).join("")}</datalist>
      <select class="inp" id="e-freq" aria-label="Répétition" ${E.confirm || (E.id && E.rec) ? "disabled" : ""}>${E.id && E.rec ? `<option value="0">Récurrent</option>` : FREQ.filter(f => E.mode === "tx" || f[0]).map(f => `<option value="${f[0]}" ${f[0] === E.freq ? "selected" : ""}>${f[1]}</option>`).join("")}</select></div>
    <div class="row" style="gap:8px;margin-top:10px">${E.mode === "tx" && !E.freq ? `<button type="button" class="chip" data-a="eDate" data-v="${t}" aria-pressed="${E.date === t}">Aujourd'hui</button><button type="button" class="chip" data-a="eDate" data-v="${y}" aria-pressed="${E.date === y}">Hier</button>` : `<span class="mut sm nw">${E.mode === "rec" ? "Prochaine échéance" : "À partir du"}</span>`}<input class="inp grow" style="min-height:42px" type="date" id="e-date" aria-label="Date" value="${E.date}"></div>
    <div id="e-hint">${entryHint()}</div>
    ${E.mode === "rec" || E.freq ? `<label class="chk"><input type="checkbox" id="e-auto" ${E.auto ? "checked" : ""}>Enregistrer automatiquement à la date</label>${fl("Jusqu'au (facultatif)", `<input class="inp" type="date" id="e-end" value="${E.end || ""}">`)}`
      : E.type === "expense" && !E.rec ? `<label class="chk"><input type="checkbox" id="e-x" ${E.x ? "checked" : ""}>Exceptionnel, hors de mes habitudes</label>` : ""}
    ${E.id && E.rec && DB.rec.some(r => r.id === E.rec) ? `<button class="link" data-a="editRec" data-v="${esc(E.rec)}" style="margin:0">Modifier toute la série</button>` : ""}
    <div class="err" id="err" role="alert"></div></div>
  <div class="pad">${["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "⌫"].map(k => `<button type="button" tabindex="-1" data-a="key" data-v="${k}" aria-label="${k === "⌫" ? "Effacer" : k === "," ? "virgule" : k}">${k === "⌫" ? icon("delete") : k}</button>`).join("")}</div>
  <div class="sf">${E.id ? `<button class="btn d sq" data-a="eDel" aria-label="Supprimer">${icon("trash-2")}</button>` : ""}${E.confirm ? `<button class="btn g" data-a="eSkip">Pas cette fois</button>` : ""}<button class="btn" data-a="eSave">${E.id ? "Enregistrer" : E.confirm ? "Confirmer" : "Ajouter"}</button>${!edit && !E.confirm ? `<button class="btn g" data-a="eSave" data-v="more">Ajouter et continuer</button>` : ""}</div>`;
}
const entryHint = () => E.mode === "rec" && !E.id && Core.ymOf(E.date) > curM() ? `<p class="sm" style="margin-top:8px"><span class="prev">attention</span> Compté à partir ${esc(de(mLong(Core.ymOf(E.date))))}, pas en ${mName(curM())}.</p>` : E.mode === "tx" && !E.freq && E.date > today() ? `<p class="sm" style="margin-top:8px"><span class="prev">prévu</span> Comptée dans la prévision ${esc(de(mLong(Core.ymOf(E.date))))}.</p>` : "";
function setAmt(v) { E.amt = v; const i = $("e-amt"); if (i.value !== v) i.value = v; i.style.width = Math.max(1, v.length) + "ch"; if ($("err")) $("err").textContent = ""; }
function pressKey(k) {
  let v = E.fresh ? "" : E.amt; E.fresh = false;
  if (k === "⌫") v = v.slice(0, -1);
  else if (k === ",") v = v.includes(",") ? v : (v || "0") + ",";
  else if (/,\d\d$/.test(v) || v.replace(/\D/g, "").length >= 9) return setAmt(v);
  else v = (v === "0" ? "" : v) + k;
  setAmt(v);
}
function pickCat(id) { E.cat = id; document.querySelectorAll(".cats [data-a=eCat]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === id)); }
function setDate(v) {
  if (!Core.isDate(v)) return; E.date = v;
  if (!E.xt && E.mode === "tx" && E.type === "expense") { E.x = v > today(); if ($("e-x")) $("e-x").checked = E.x; }
  $("e-date").value = v; $("e-hint").innerHTML = entryHint();
  document.querySelectorAll("[data-a=eDate]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v));
}
function goalForSave() {
  if (E.goal && DB.goals.some(g => g.id === E.goal)) return E.goal;
  let g = DB.goals.find(g => g.id === "free"); if (!g) { g = { id: "free", name: "Épargne libre", target: 0, base: 0, icon: "piggy-bank", due: null }; DB.goals.push(g); }
  return g.id;
}
function saveEntry(more) {
  const amount = Core.parseAmount(E.amt), snap = JSON.stringify(DB), t = today();
  if (!(amount > 0)) return err("Entre un montant supérieur à 0.");
  if (!Core.isDate(E.date)) return err("Choisis une date.");
  const label = E.label.trim(), isSave = E.type === "save", goal = isSave ? goalForSave() : undefined, cat = isSave ? "save" : E.cat;
  if (isSave && E.neg && E.mode === "tx") { const g = DB.goals.find(g => g.id === goal), old = E.id ? DB.tx.find(x => x.id === E.id) : null, av = Core.goalSaved(DB, g) - (old && old.goal === goal ? old.amount : 0); if (amount > av + .005) return err(`Il n'y a que ${eurT(av)} sur « ${g.name} ».`); }
  let msg;
  if (isSave && E.neg && E.mode === "tx" && E.freq) return err("Un retrait ne peut pas se répéter. Choisis « Une seule fois ».");
  if (E.mode === "rec" || E.freq) {
    if (E.end && E.end < E.date) return err("La date de fin est avant la première échéance.");
    const old = E.mode === "rec" && E.id ? DB.rec.find(r => r.id === E.id) : null;
    const r = Object.assign(old || { id: Core.uid() }, { type: E.type, cat, goal, label, amount, freq: E.freq || 1, next: E.date, end: E.end || null, auto: E.auto });
    if (!old || E.date !== E.date0) r.day = +E.date.slice(8);
    if (!old) { DB.rec.push(r); Core.linkPast(DB, r); }
    if (E.mode === "tx" && E.id) { const x = DB.tx.find(x => x.id === E.id); if (x) { Object.assign(x, { type: E.type, cat, amount, label, date: E.date, rec: r.id }); delete x.x; if (goal) x.goal = goal; Core.advance(r); } }
    const n = Core.postDue(DB, t).length;
    msg = old ? "Récurrent modifié" : n ? `Récurrent ajouté, ${n} échéance${n > 1 ? "s" : ""} enregistrée${n > 1 ? "s" : ""}` : `Récurrent ajouté, prochaine échéance ${dRel(r.next)}`;
  } else {
    const x = E.id ? DB.tx.find(x => x.id === E.id) : { id: Core.uid() };
    Object.assign(x, { type: E.type, cat, amount: isSave && E.neg ? -amount : amount, label, date: E.date });
    if (isSave) x.goal = goal; else delete x.goal;
    if (E.type === "expense" && E.x && !x.rec) x.x = 1; else delete x.x;
    if (E.confirm) { x.rec = E.confirm; const r = DB.rec.find(r => r.id === E.confirm); if (r) Core.advance(r); }
    if (!E.id) DB.tx.push(x);
    const b = DB.budgets[cat], m = Core.ymOf(E.date), v = b && E.type === "expense" ? Core.spent(DB, m, cat, t) : 0;
    msg = E.id ? "Opération modifiée" : b && v > b ? `Ajouté. Enveloppe ${catOf(cat).n} dépassée de ${eurT(v - b)}` : b && v >= b * .8 ? `Ajouté. Reste ${eurT(b - v)} en ${catOf(cat).n}` : E.date > t ? "Ajouté à la prévision" : `${eurT(amount)} ajoutés`;
  }
  save(); render();
  if (more) { const { type, date, goal } = E; openEntry({ type, date, goal }); } else closeSheet();
  toast(msg, E.id || more ? null : snap);
}

/* ============ AUTRES FEUILLES ============ */
function sheetBalance() {
  const b = Core.balanceAt(DB, today());
  openSheet("Solde de ton compte", `<p class="mut">Regarde l'application de ta banque et recopie le montant du jour. Refais-le quand tu vois un écart.</p>${fl("Solde aujourd'hui", money("b-v", DB.open == null ? "" : b))}<label class="chk"><input type="checkbox" id="b-neg" ${b < 0 ? "checked" : ""}>Je suis à découvert</label>`, `<button class="btn" data-a="saveBalance">Enregistrer</button>`);
  const i = $("b-v"); if (b < 0) i.value = amtStr(b); i.focus(); i.select();
}
function sheetBudget(id) {
  const c = catOf(id), b = DB.budgets[id], ms = Core.activeMonths(DB, today()), avg = ms.length ? ms.reduce((a, m) => a + Core.spent(DB, m, id), 0) / ms.length : 0, sug = Math.ceil(avg / 10) * 10;
  openSheet(`Enveloppe ${esc(c.n)}`, `${fl("Plafond par mois", money("bu-v", b))}${sug ? `<div class="row sp" style="margin-top:12px"><span class="mut sm">Tu dépenses ${eur(avg, { r: 1 })} par mois en moyenne.</span><button class="chip" data-a="buFill" data-v="${sug}">Mettre ${eurT(sug)}</button></div>` : ""}`,
    `${b ? `<button class="btn d sq" data-a="saveBudget" data-v="${esc(id)}" data-del="1" aria-label="Retirer l'enveloppe">${icon("trash-2")}</button>` : ""}<button class="btn" data-a="saveBudget" data-v="${esc(id)}">Enregistrer</button>`);
  $("bu-v").focus();
}
function sheetAllBudgets() {
  openSheet("Enveloppes mensuelles", `<p class="mut">Valables tous les mois jusqu'à modification. Laisse vide pour ne pas limiter.</p>${expCats().map(c => `<label class="li">${tile(c)}<span class="grow t">${esc(c.n)}</span><span style="width:130px">${money("al-" + esc(c.id), DB.budgets[c.id], "aucune")}</span></label>`).join("")}<div class="row sp b" style="padding-top:12px"><span>Total</span><span id="al-tot">${eur(Object.values(DB.budgets).reduce((a, v) => a + v, 0))}</span></div>`, `<button class="btn" data-a="saveAll">Enregistrer</button>`);
}
function sheetEst(id) {
  const c = catOf(id), e = sim().exp[id] || sim().inc[id], man = DB.est[id] != null;
  openSheet(`${esc(c.n)} : montant par mois`, `<p class="mut">Montant courant utilisé dans la prévision, en plus de tes récurrents.</p>${fl("Estimation par mois", money("es-v", Math.round(e.v)))}`, `${man ? `<button class="btn g" data-a="saveEst" data-v="${esc(id)}" data-del="1">Revenir à l'automatique</button>` : ""}<button class="btn" data-a="saveEst" data-v="${esc(id)}">Enregistrer</button>`);
  $("es-v").focus(); $("es-v").select();
}
let pickIcon = "";
function iconPicker(list) { return `<div class="fl"><span>Icône</span><div class="chips" style="gap:6px">${list.map(i => `<button type="button" class="chip" style="padding:0 11px" data-a="pickIcon" data-v="${i}" aria-pressed="${i === pickIcon}" aria-label="${i}">${icon(i)}</button>`).join("")}</div></div>`; }
function sheetGoal(id) {
  const g = DB.goals.find(x => x.id === id), r = g && DB.rec.find(r => r.type === "save" && r.goal === g.id && !Core.over(r)); pickIcon = g ? g.icon : "target";
  openSheet(g ? "Modifier l'objectif" : "Nouvel objectif", `${fl("Nom", `<input class="inp" id="g-n" maxlength="40" placeholder="Vacances, fonds d'urgence…" value="${esc(g ? g.name : "")}">`)}
    <div class="two">${fl("Montant visé", money("g-t", g && g.target, "facultatif"))}${fl("Pour quand", `<input class="inp" id="g-d" type="month" min="${curM()}" value="${g && g.due || ""}">`)}</div>
    ${g ? "" : fl("Déjà de côté", money("g-b", ""))}
    <div class="two">${fl("Versement par mois", money("g-m", r && r.freq === 1 ? r.amount : "", "aucun"))}${fl("Le combien du mois", `<input class="inp" id="g-j" inputmode="numeric" placeholder="1" value="${r ? r.day : ""}">`)}</div><p class="sm mut" id="g-h" style="margin-top:8px"></p>${iconPicker(GOAL_ICONS)}`,
    `${g ? `<button class="btn d sq" data-a="delGoal" data-v="${esc(g.id)}" aria-label="Supprimer l'objectif">${icon("trash-2")}</button>` : ""}<button class="btn" data-a="saveGoal" data-v="${g ? esc(g.id) : ""}">${g ? "Enregistrer" : "Créer l'objectif"}</button>`);
  goalHint(g); if (!g) $("g-n").focus();
}
function goalHint(g) {
  const h = $("g-h"); if (!h) return;
  const t = Core.parseAmount($("g-t").value), have = g ? Core.goalSaved(DB, g) : Core.parseAmount($("g-b") ? $("g-b").value : 0), m = Core.parseAmount($("g-m").value), due = $("g-d").value, left = t - have;
  const day = Math.min(Core.dim(curM()), parseInt($("g-j").value, 10) || 1);
  const need = due && left > 0 ? Math.ceil(left / Math.max(1, Core.diffM(curM(), due))) : 0;
  h.textContent = left <= 0 ? "" : m > 0 ? `À ce rythme, atteint en ${mLong(Core.addM(curM(), Math.ceil(left / m) - (day > +today().slice(8) ? 1 : 0)))}.${need > m ? ` Pour ${mLong(due)}, il faut ${eurT(need)} par mois.` : ""}` : need ? `Il faut mettre ${eurT(need)} par mois de côté.` : "";
}
function saveGoal(id) {
  const name = $("g-n").value.trim(), target = Core.parseAmount($("g-t").value), m = Core.parseAmount($("g-m").value), day = Math.min(31, Math.max(1, parseInt($("g-j").value, 10) || 1)), snap = JSON.stringify(DB);
  if (!name) return err("Donne un nom à l'objectif.");
  let g = DB.goals.find(x => x.id === id);
  if (!g) { g = { id: Core.uid(), base: Core.parseAmount($("g-b").value) }; DB.goals.push(g); }
  Object.assign(g, { name, target, due: $("g-d").value || null, icon: pickIcon });
  const r = DB.rec.find(r => r.type === "save" && r.goal === g.id && !Core.over(r)), t = today();
  let next = Core.atDay(curM(), day); if (next <= t) next = Core.atDay(Core.addM(curM(), 1), day);
  if (m > 0 && !r) DB.rec.push({ id: Core.uid(), type: "save", cat: "save", goal: g.id, label: "", amount: m, freq: 1, day, next, end: null, auto: true });
  else if (m > 0 && r.freq === 1) { r.amount = m; if (r.day !== day) { r.day = day; r.next = next; } }
  else if (!m && r && r.freq === 1) DB.rec = DB.rec.filter(x => x !== r);
  save(); closeSheet(); render(); toast(id ? "Objectif modifié" : "Objectif créé", id ? null : snap);
}
async function delGoal(id) {
  const g = DB.goals.find(x => x.id === id), v = Core.goalSaved(DB, g), snap = JSON.stringify(DB);
  const opts = v > 0 ? [["keep", "Garder l'argent en épargne libre"], ["back", "Le remettre sur mon compte"], ["gone", "Je l'ai déjà dépensé"]].filter(o => !(id === "free" && o[0] === "keep")) : [["gone", "Supprimer", "d"]];
  const k = await ask(`Supprimer « ${esc(g.name)} » ?`, v > 0 ? `Que deviennent les ${esc(eurT(v))} mis de côté ?` : "L'objectif et son versement automatique seront supprimés.", opts); if (!k) return;
  if (k === "keep") { E = { goal: null }; const f = DB.goals.find(x => x.id === goalForSave()); f.base = Core.r2(f.base + g.base); DB.tx.forEach(t => { if (t.goal === id) t.goal = f.id; }); }
  if (k === "back") DB.tx.push({ id: Core.uid(), type: "save", cat: "save", amount: -v, label: "Retrait : " + g.name, date: today() });
  DB.goals = DB.goals.filter(x => x !== g); DB.rec = DB.rec.filter(r => r.goal !== id);
  DB.tx = DB.tx.filter(t => !(t.goal === id && t.date > today()));
  save(); closeSheet(); render(); toast("Objectif supprimé", snap);
}
let catBack = null;
function sheetCat(id) {
  const c = DB.cats.find(x => x.id === id); pickIcon = c ? c.i : CAT_ICONS[0];
  openSheet(c ? "Modifier la catégorie" : "Nouvelle catégorie", `${fl("Nom", `<input class="inp" id="c-n" maxlength="14" placeholder="Famille, sport…" value="${esc(c ? c.n : "")}">`)}${fl("Dans la répartition 50/30/20, c'est", `<select class="inp" id="c-k"><option value="0">Un besoin</option><option value="1" ${c && c.k ? "selected" : ""}>Une envie</option></select>`)}${iconPicker(CAT_ICONS)}`,
    `${c ? `<button class="btn d sq" data-a="delCat" data-v="${esc(c.id)}" aria-label="Supprimer la catégorie">${icon("trash-2")}</button>` : ""}<button class="btn" data-a="saveCat" data-v="${c ? esc(c.id) : ""}">${c ? "Enregistrer" : "Créer la catégorie"}</button>`);
  $("c-n").focus();
}

/* ============ FICHIERS ============ */
function download(name, content, type) {
  if (PREVIEW) { toast("L'export fonctionne dans l'app installée, pas dans cet aperçu."); return false; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); return true;
}
const csv = s => { s = String(s); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
function exportCSV() {
  const L = DB.tx.slice().sort((a, b) => a.date < b.date ? -1 : 1).map(t => [t.date, { income: "revenu", expense: "dépense", save: "épargne" }[t.type], csv(t.type === "save" ? "Épargne" : catOf(t.cat).n), csv(txTitle(t)), String(Core.effect(t)).replace(".", ","), t.rec ? "oui" : "non"].join(";"));
  if (download("mes-finances-operations.csv", "\ufeff" + ["date;type;catégorie;libellé;montant;récurrent", ...L].join("\r\n"), "text/csv;charset=utf-8")) toast("CSV exporté");
}
$("importFile").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  let d; try { const raw = JSON.parse(await f.text()); if (!raw || !Array.isArray(raw.tx)) throw 0; d = Core.fix(raw); } catch (x) { return toast("Ce fichier n'est pas une sauvegarde de Mes Finances."); }
  if (!await ask("Importer cette sauvegarde ?", `${d.tx.length} opérations, ${d.goals.length} objectif(s), ${d.rec.length} récurrent(s). Tes données actuelles seront remplacées.`, [["ok", "Importer"]])) return;
  const snap = JSON.stringify(DB); DB = d; Core.postDue(DB, today()); save(); applyTheme(); render(); toast("Sauvegarde importée", snap);
};

/* ============ ACTIONS ============ */
const go = t => { ui.tab = t; render(); scrollTo(0, 0); };
const nextDay = d => { const x = Core.atDay(curM(), d); return x > today() ? x : Core.atDay(Core.addM(curM(), 1), d); };
const re = () => { const y = scrollY; render(); scrollTo(0, y); };
const A = {
  go, close: closeSheet,
  add: () => openEntry(ui.tab === "savings" ? { type: "save" } : ui.tab === "budget" && ui.month > curM() ? { date: ui.month + "-01", x: true } : {}),
  hide: () => { DB.settings.hide = !DB.settings.hide; save(); re(); },
  undo: () => { if (toast.snap) { DB = Core.fix(JSON.parse(toast.snap)); toast.snap = null; save(); re(); $("toast").classList.remove("show"); } },
  openSeg: v => { ui.seg = v; ui.month = curM(); ui.q = ""; go("budget"); },
  seg: v => { ui.seg = v; re(); }, sseg: v => { ui.sseg = v; re(); },
  month: v => { ui.month = Core.addM(ui.month, +v); ui.q = ""; re(); },
  openMonth: v => { ui.month = v; ui.seg = "ops"; ui.q = ""; go("budget"); },
  serie: v => { ui.serie = v; re(); }, horizon: v => { ui.horizon = v; ui.pick = null; re(); }, past: () => { ui.past = !ui.past; re(); },
  pick: v => { if (ui.tab !== "forecast") { ui.pick = v; return go("forecast"); } ui.pick = ui.pick === v ? null : v; re(); },
  bm: d => { ui.bm = Core.addM(ui.bm, +d); re(); },
  simStep: (id, el) => { const x = simItems().find(i => i.id === id), v = ui.adj[id] == null ? x.v : ui.adj[id]; simSet(id, v + stepOf(Math.max(x.v, v)) * +el.dataset.d); },
  simCut: () => { simItems().filter(x => x.g === "vari").forEach(x => { ui.adj[x.id] = Math.round(x.v * .9); }); re(); },
  simReset: () => { ui.adj = {}; re(); }, simApply,
  basis: v => { DB.settings.basis = v; save(); re(); },
  theme: v => { DB.settings.theme = v; save(); applyTheme(); re(); },
  planFor: m => openEntry({ date: m > curM() ? m + "-01" : m === curM() ? Core.addD(today(), 1) : today(), x: true }),

  editTx: id => { const t = DB.tx.find(x => x.id === id); if (t) openEntry({ id, type: t.type, amt: amtStr(t.amount), cat: t.cat, goal: t.goal, neg: t.amount < 0, label: t.label, date: t.date, x: !!t.x, xt: true, rec: t.rec, fresh: true }); },
  editRec: id => { const r = DB.rec.find(x => x.id === id); if (r) openEntry({ mode: "rec", id, type: r.type, amt: amtStr(r.amount), cat: r.cat, goal: r.goal, label: r.label, date: r.next, date0: r.next, freq: r.freq, auto: r.auto, end: r.end, fresh: true }); },
  newRec: () => openEntry({ mode: "rec", freq: 1, date: Core.atDay(Core.addM(curM(), 1), 1) }),
  tpl: i => { const x = TEMPLATES[i]; openEntry({ mode: "rec", freq: 1, ...x, label: x.type === "save" ? "" : x.label, touched: true, date: nextDay(x.type === "income" ? 28 : 5) }); },
  confirm: id => { const r = DB.rec.find(x => x.id === id); if (r) openEntry({ confirm: id, type: r.type, amt: amtStr(r.amount), cat: r.cat, goal: r.goal, label: r.label, date: r.next, touched: true, fresh: true }); },
  sugYes: i => { const s = Core.suggestions(DB, today())[i], snap = JSON.stringify(DB); if (!s) return; const r = { id: Core.uid(), type: s.type, cat: s.cat, label: s.label, amount: s.amount, freq: 1, day: s.day, next: s.next, end: null, auto: true }; DB.rec.push(r); Core.linkPast(DB, r); save(); re(); toast(`Récurrent ajouté, prochaine échéance ${dRel(s.next)}`, snap); },
  sugNo: i => { const s = Core.suggestions(DB, today())[i]; if (s) { DB.nosug[s.key] = 1; save(); re(); } },

  key: pressKey, eCat: id => { E.touched = true; pickCat(id); }, eDate: v => setDate(v),
  eType: v => { if (v === E.type) return; E.type = v; E.cat = v === "income" ? "salaire" : v === "save" ? "save" : "alim"; E.touched = false; if (v === "save" && !E.goal) E.goal = DB.goals[0] ? DB.goals[0].id : ""; drawEntry(); $("e-amt").focus(); },
  eGoal: v => { E.goal = v; document.querySelectorAll("[data-a=eGoal]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v)); },
  eNeg: v => { E.neg = v === "out"; document.querySelectorAll("[data-a=eNeg]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v)); },
  eQuick: i => { const f = Core.frequent(DB, today(), E.type)[i]; E.label = f.label; $("e-label").value = f.label; E.touched = true; pickCat(f.cat); setAmt(amtStr(f.amount)); E.fresh = true; },
  eSave: v => saveEntry(v === "more"),
  eSkip: () => { const r = DB.rec.find(x => x.id === E.confirm), snap = JSON.stringify(DB); if (r) Core.advance(r); save(); closeSheet(); render(); toast("Échéance ignorée", snap); },
  eDel: () => { const snap = JSON.stringify(DB); if (E.mode === "rec") DB.rec = DB.rec.filter(r => r.id !== E.id); else DB.tx = DB.tx.filter(t => t.id !== E.id); save(); closeSheet(); re(); toast(E.mode === "rec" ? "Récurrent supprimé, l'historique est gardé" : "Opération supprimée", snap); },
  late: sheetLate,
  saveLate: () => { const snap = JSON.stringify(DB), m = curM(); let n = 0; document.querySelectorAll("[data-late]").forEach(c => { const r = DB.rec.find(x => x.id === c.dataset.late); if (!r) return; if (c.checked) { r.next = Core.atDay(m, r.day); n++; } else DB.nosug["s|" + r.id + "|" + m] = 1; }); Core.postDue(DB, today()); save(); closeSheet(); re(); toast(n ? `${n} récurrent${n > 1 ? "s" : ""} ajouté${n > 1 ? "s" : ""} en ${mName(m)}` : "C'est noté", snap); },
  dblKeep: (n, el) => { const x = Core.doubles(DB, today())[n], snap = JSON.stringify(DB); if (!x) return; Core.keepOne(DB, x, +el.dataset.i); save(); re(); toast("Compté une seule fois. Vérifie le solde du compte", snap); },
  dblOk: id => { DB.nosug["d|" + id + "|" + curM()] = 1; save(); re(); },
  outYes: id => { const t = DB.tx.find(x => x.id === id), snap = JSON.stringify(DB); if (t) { t.x = 1; save(); re(); toast("Dépense unique : sortie du rythme moyen", snap); } },
  outNo: id => { DB.nosug["x|" + id] = 1; save(); re(); },
  eNewCat: () => { catBack = { ...E }; sheetCat(); },

  setBalance: sheetBalance,
  saveBalance: () => { const raw = $("b-v").value.trim(); if (!/\d/.test(raw)) return err("Entre un montant."); const n = Math.abs(Core.parseAmount(raw.replace("−", "-"))), neg = $("b-neg").checked || /^[-−]/.test(raw); DB.open = Core.openFor(DB, today(), neg ? -n : n); save(); closeSheet(); render(); toast("Solde enregistré"); },
  editBudget: sheetBudget, allBudgets: sheetAllBudgets, buFill: v => { $("bu-v").value = v; },
  saveBudget: (id, el) => { const n = Core.parseAmount($("bu-v").value); if (el.dataset.del || !n) delete DB.budgets[id]; else if (n < 0) return err("Entre un montant positif."); else DB.budgets[id] = n; save(); closeSheet(); re(); toast(DB.budgets[id] ? `Enveloppe ${catOf(id).n} : ${eurT(n)}` : "Enveloppe retirée"); },
  saveAll: () => { expCats().forEach(c => { const n = Core.parseAmount($("al-" + c.id).value); if (n > 0) DB.budgets[c.id] = n; else delete DB.budgets[c.id]; }); save(); closeSheet(); re(); toast("Enveloppes enregistrées"); },
  editEst: sheetEst, saveEst: (id, el) => { if (el.dataset.del) delete DB.est[id]; else DB.est[id] = Math.max(0, Core.parseAmount($("es-v").value)); save(); closeSheet(); re(); toast("Prévision mise à jour"); },
  pickIcon: v => { pickIcon = v; document.querySelectorAll("[data-a=pickIcon]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v)); },
  editGoal: sheetGoal, saveGoal, delGoal, goalIn: id => openEntry({ type: "save", goal: id }), goalOut: id => openEntry({ type: "save", goal: id, neg: true }),
  newCat: id => { catBack = null; sheetCat(id); },
  saveCat: id => { const n = $("c-n").value.trim(); if (!n) return err("Donne un nom à la catégorie."); let c = DB.cats.find(x => x.id === id); if (!c) { c = { id: "c" + Core.uid() }; DB.cats.push(c); } Object.assign(c, { n, i: pickIcon, k: +$("c-k").value }); save(); if (catBack) { const b = catBack; catBack = null; openEntry({ ...b, cat: c.id, touched: true }); } else { closeSheet(); toast("Catégorie enregistrée"); } re(); },
  delCat: async id => { const c = DB.cats.find(x => x.id === id); if (!await ask(`Supprimer « ${esc(c.n)} » ?`, "Ses opérations passeront dans « Autre ».", [["ok", "Supprimer", "d"]])) return; const snap = JSON.stringify(DB); DB.cats = DB.cats.filter(x => x !== c); [...DB.tx, ...DB.rec].forEach(t => { if (t.cat === id) t.cat = "autre"; }); delete DB.budgets[id]; delete DB.est[id]; save(); closeSheet(); re(); toast("Catégorie supprimée", snap); },

  exportJSON: () => { if (download(`mes-finances-sauvegarde-${today()}.json`, JSON.stringify(DB, null, 2), "application/json")) { DB.settings.lastExport = today(); save(); re(); toast("Sauvegarde exportée"); } },
  importJSON: () => $("importFile").click(), exportCSV,
  wipe: async () => { if (!await ask("Tout effacer ?", "Opérations, récurrents, enveloppes et objectifs seront supprimés de cet appareil. Exporte une sauvegarde avant si tu veux pouvoir revenir en arrière.", [["ok", "Tout effacer", "d"]])) return; DB = Core.fix({ settings: { currency: cur(), theme: DB.settings.theme } }); save(); ui.month = curM(); go("home"); toast("Données effacées"); }
};
document.addEventListener("click", e => {
  if (e.target === $("sheet")) return closeSheet();
  const b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
  const f = A[b.dataset.a]; if (f) f(b.dataset.v === "" ? undefined : b.dataset.v, b);
});
document.addEventListener("input", e => {
  const i = e.target.id, v = e.target.value;
  if (e.target.dataset.sim) simSet(e.target.dataset.sim, Core.parseAmount(v), true);
  else if (i === "e-amt") { E.fresh = false; setAmt(v.replace(".", ",").replace(/[^\d,]/g, "").replace(/(,\d{0,2}).*$/, "$1")); }
  else if (i === "e-label") { E.label = v; if (!E.touched && E.type !== "save") { const c = Core.guessCat(DB, v, E.type); if (c && catOf(c).id === c) pickCat(c); } }
  else if (i === "q") { ui.q = v; $("ops").innerHTML = opsList(); }
  else if (i.startsWith("ci-")) { ui.ci = { m: Core.parseAmount($("ci-m").value), y: Core.parseAmount($("ci-y").value), r: Core.parseAmount($("ci-r").value) }; $("ci").innerHTML = ciHtml(); }
  else if (/^g-[tbmdj]$/.test(i)) { const b = document.querySelector("[data-a=saveGoal]"); goalHint(DB.goals.find(g => g.id === b.dataset.v)); }
  else if (i.startsWith("al-")) $("al-tot").innerHTML = eur(expCats().reduce((a, c) => a + Core.parseAmount($("al-" + c.id).value), 0));
});
document.addEventListener("change", e => {
  const i = e.target.id, v = e.target.value;
  if (i === "e-date") setDate(v); else if (i === "e-freq") { E.freq = +v; drawEntry(); } else if (i === "e-auto") E.auto = e.target.checked; else if (i === "e-end") E.end = v;
  else if (i === "e-x") { E.x = e.target.checked; E.xt = true; } else if (i === "s-cur") { DB.settings.currency = v; save(); re(); }
});
document.addEventListener("keydown", e => {
  if (!$("sheet").open || $("ask").open) return;
  const a = document.activeElement, field = a && /INPUT|SELECT/.test(a.tagName);
  if (e.key === "Enter" && field && a.type !== "checkbox") { const b = $("sheet").querySelector(".sf .btn:not(.d):not(.g)"); if (b) { e.preventDefault(); b.click(); } }
  else if (E && $("e-amt") && (!field || a.id === "e-amt") && !e.ctrlKey && !e.metaKey) {
    const k = e.key === "Backspace" ? "⌫" : e.key === "." ? "," : e.key;
    if (/^[0-9,⌫]$/.test(k) && (a.id !== "e-amt" || E.fresh)) { e.preventDefault(); pressKey(k); }
  }
});

/* ============ DÉMARRAGE ============ */
const mq = matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  const r = document.documentElement, t = DB.settings.theme; r.dataset.mode = t === "auto" ? (r.dataset.theme || (mq.matches ? "dark" : "light")) : t;
}
mq.addEventListener("change", applyTheme);
new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

let day = today();
function catchUp() {
  const made = Core.postDue(DB, today());
  if (made.length) { save(); toast(made.length === 1 ? `${txTitle(made[0])} enregistré automatiquement` : `${made.length} échéances enregistrées automatiquement`); }
  return made.length;
}
document.addEventListener("visibilitychange", () => { if (document.hidden) return; const n = catchUp(); if ((n || day !== today()) && !$("sheet").open) { day = today(); re(); } });
addEventListener("storage", e => { if (e.key === KEY && e.newValue) { DB = load(); if (!$("sheet").open) re(); } });

NAV.forEach(([t, i, l]) => { $("nav-" + t).innerHTML = icon(i) + `<span>${l}</span>`; });
$("nav-add").innerHTML = icon("plus");
applyTheme(); render(); catchUp() && render();
const wanted = new URLSearchParams(location.search).get("add");
if (["expense", "income", "save"].includes(wanted)) openEntry({ type: wanted });

if (!PREVIEW) {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(ok => { persist = ok ? "Stockage protégé contre l'effacement automatique." : "Stockage standard : pense aux sauvegardes."; }).catch(() => {});
}
