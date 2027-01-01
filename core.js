/* ============ MES FINANCES : core.js ============
   Calculs purs (aucun accès à l'écran) : dates, migration, échéances, prévisions.

   Conventions
   - date : "AAAA-MM-JJ", mois : "AAAA-MM"
   - opération (tx) : {id, type:"expense"|"income"|"save", cat, goal?, amount, label, date, rec?, x?}
       type "save" : virement vers l'épargne (montant négatif = retrait vers le compte)
       rec : id de l'opération récurrente d'origine ; x:1 = exceptionnelle, ignorée dans les habitudes
   - récurrente (rec) : {id, type, cat, goal?, label, amount, freq (en mois), day, next, end?, auto}
   - objectif (goal) : {id, name, target, base, icon, due?}  épargné = base + virements
   - open : solde du compte avant toutes les opérations saisies (null = pas encore renseigné)
*/
const Core = (() => {
  const pad = n => String(n).padStart(2, "0");
  const r2 = n => Math.round(n * 100) / 100;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- Dates ---------- */
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const ymOf = date => date.slice(0, 7);
  const dim = m => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo, 0).getDate(); };
  const addM = (m, n) => { const [y, mo] = m.split("-").map(Number); const d = new Date(y, mo - 1 + n, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
  const diffM = (a, b) => { const [y1, m1] = a.split("-").map(Number), [y2, m2] = b.split("-").map(Number); return (y2 - y1) * 12 + m2 - m1; };
  const atDay = (m, day) => m + "-" + pad(Math.min(Math.max(1, day), dim(m)));
  const addD = (date, n) => { const [y, m, d] = date.split("-").map(Number); return iso(new Date(y, m - 1, d + n)); };
  const range = (a, b) => { const out = []; for (let m = a; m <= b; m = addM(m, 1)) out.push(m); return out; };
  const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s);

  /* ---------- Données : nettoyage et migration v1/v2 vers v3 ---------- */
  const EMOJI = { "🎯": "target", "✈️": "plane", "🏠": "house", "🚗": "car", "💻": "laptop", "🎓": "graduation-cap", "💍": "gift", "🛡️": "shield", "🏖️": "umbrella" };
  const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const str = v => (v == null ? "" : String(v));

  function fix(raw) {
    const d = raw && typeof raw === "object" ? raw : {};
    const out = { v: 3 };
    out.tx = (Array.isArray(d.tx) ? d.tx : []).map(t => {
      const o = {
        id: str(t.id) || uid(),
        type: ["income", "save"].includes(t.type) ? t.type : "expense",
        cat: str(t.cat) || "autre", amount: r2(num(t.amount)),
        label: str(t.label), date: str(t.date).slice(0, 10)
      };
      if (t.goal) o.goal = str(t.goal);
      if (t.rec) o.rec = str(t.rec);
      if (t.x) o.x = 1;
      return o;
    }).filter(t => isDate(t.date) && t.amount !== 0);
    out.budgets = {};
    for (const [k, v] of Object.entries(d.budgets || {})) if (num(v) > 0) out.budgets[k] = num(v);
    out.goals = (Array.isArray(d.goals) ? d.goals : []).map((g, i) => ({
      id: str(g.id) || "g" + i + uid(), name: str(g.name) || "Épargne", target: Math.max(0, num(g.target)),
      base: r2(num(g.base != null ? g.base : g.saved)), icon: str(g.icon) || EMOJI[g.emoji] || "target",
      due: /^\d{4}-\d{2}$/.test(g.due) ? g.due : null
    }));
    out.rec = (Array.isArray(d.rec) ? d.rec : []).map(r => ({
      id: str(r.id) || uid(), type: ["income", "save"].includes(r.type) ? r.type : "expense",
      cat: str(r.cat) || "autre", goal: r.goal ? str(r.goal) : undefined, label: str(r.label),
      amount: r2(Math.abs(num(r.amount))), freq: [1, 2, 3, 6, 12].includes(+r.freq) ? +r.freq : 1,
      day: Math.min(31, Math.max(1, num(r.day) || 1)), next: str(r.next).slice(0, 10),
      end: isDate(str(r.end)) ? r.end : null, auto: r.auto !== false
    })).filter(r => isDate(r.next) && r.amount > 0);
    /* Réparation : un retrait répété était enregistré comme un versement, avec un libellé « Retrait » trompeur */
    out.rec.forEach(r => { if (r.type === "save" && /^Retrait : /.test(r.label)) { out.tx.forEach(t => { if (t.rec === r.id && t.amount > 0 && t.label === r.label) t.label = ""; }); r.label = ""; } });
    out.cats = (Array.isArray(d.cats) ? d.cats : []).map(c => ({ id: str(c.id) || "c" + uid(), n: str(c.n) || "Catégorie", i: str(c.i) || "package", k: +c.k || 0 }));
    out.est = {};
    for (const [k, v] of Object.entries(d.est || {})) if (v !== null && num(v) >= 0) out.est[k] = num(v);
    out.nosug = d.nosug && typeof d.nosug === "object" ? d.nosug : {};
    out.open = d.open == null || !Number.isFinite(+d.open) ? null : +d.open;
    const s = d.settings || {};
    out.settings = {
      currency: str(s.currency) || "€", theme: ["dark", "light", "auto"].includes(s.theme) ? s.theme : "auto",
      basis: s.basis === "budget" ? "budget" : "habit", hide: !!s.hide, lastExport: str(s.lastExport)
    };
    return out;
  }

  /* ---------- Soldes ---------- */
  const effect = t => t.type === "income" ? t.amount : -t.amount;   // effet sur le compte courant
  const netTo = (db, date) => db.tx.reduce((a, t) => t.date <= date ? a + effect(t) : a, 0);
  const balanceAt = (db, date) => r2((db.open || 0) + netTo(db, date));
  const goalSaved = (db, g, date) => r2(g.base + db.tx.reduce((a, t) => t.type === "save" && t.goal === g.id && (!date || t.date <= date) ? a + t.amount : a, 0));
  const savingsAt = (db, date) => r2(db.goals.reduce((a, g) => a + goalSaved(db, g, date), 0));
  const openFor = (db, date, balance) => r2(balance - netTo(db, date));

  /* ---------- Échéances récurrentes ---------- */
  const advance = r => { r.next = atDay(addM(ymOf(r.next), r.freq), r.day); return r; };
  const over = r => !!(r.end && r.next > r.end);
  function occurrences(r, from, to) {
    const out = [], c = { ...r };
    for (let i = 0; i < 600 && c.next <= to && !over(c); i++) { out.push(c.next < from ? from : c.next); advance(c); }
    return out;
  }
  const toTx = (r, date) => {
    const t = { id: uid(), type: r.type, cat: r.cat, amount: r.amount, label: r.label, date, rec: r.id };
    if (r.goal) t.goal = r.goal;
    return t;
  };
  /* Enregistre les échéances automatiques arrivées à terme. Renvoie les opérations créées. */
  function postDue(db, today) {
    const made = [];
    db.rec.forEach(r => {
      if (!r.auto) return;
      for (let i = 0; i < 600 && r.next <= today && !over(r); i++) { made.push(toTx(r, r.next)); advance(r); }
    });
    db.tx.push(...made);
    return made;
  }
  const waiting = (db, today) => db.rec.filter(r => !r.auto && r.next <= today && !over(r));

  /* ---------- Habitudes ---------- */
  const norm = s => str(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

  /* Mois complets réellement utilisés (au plus 6, sur les 12 derniers) : un mois sans saisie ne fausse pas la moyenne */
  function activeMonths(db, today) {
    const cur = ymOf(today), lo = addM(cur, -12), seen = new Set();
    let first = null;
    db.tx.forEach(t => {
      if (t.type !== "save" && (!first || t.date < first)) first = t.date;
      const m = ymOf(t.date);
      if (t.type === "expense" && !t.rec && m < cur && m >= lo) seen.add(m);
    });
    let list = [...seen].sort().reverse();
    if (list.length > 1 && first && +first.slice(8) > 10) list = list.filter(m => m !== ymOf(first)); // premier mois incomplet
    return list.slice(0, 6);
  }

  const NO_HABIT = ["cadeau", "autre_in"]; // revenus imprévisibles
  /* Estimation mensuelle hors récurrents : {cat: {v, src}} */
  function estimates(db, today, cats, type, basis = db.settings.basis) {
    const months = activeMonths(db, today), cur = ymOf(today), out = {};
    const free = db.tx.filter(t => t.type === type && !t.rec && !t.x && t.date <= today);
    cats.forEach(id => {
      const mine = free.filter(t => t.cat === id);
      const fixed = db.rec.filter(r => r.type === type && r.cat === id && !over(r)).reduce((a, r) => a + r.amount / r.freq, 0);
      const env = type === "expense" && db.budgets[id] ? Math.max(0, db.budgets[id] - fixed) : null;
      let habit = null;
      if (type === "income" && NO_HABIT.includes(id)) habit = 0;
      else if (months.length) habit = mine.filter(t => months.includes(ymOf(t.date))).reduce((a, t) => a + t.amount, 0) / months.length;
      else if (type === "income" && mine.length) habit = mine[mine.length - 1].amount;
      else if (+today.slice(8) >= 10) { const s = mine.filter(t => ymOf(t.date) === cur).reduce((a, t) => a + t.amount, 0); if (s) habit = s / +today.slice(8) * dim(cur); }
      const last = mine.reduce((a, t) => t.date > a ? t.date : a, "");
      let v, src;
      if (basis === "budget" && env != null) { v = env; src = "enveloppe"; }
      else if (db.est[id] != null) { v = db.est[id]; src = "manuel"; }
      else if (habit != null) { v = habit; src = "habitude"; }
      else if (env != null) { v = env; src = "enveloppe"; }
      else { v = 0; src = "habitude"; }
      out[id] = { v: r2(v), src, day: last ? +last.slice(8) : 1 };
    });
    return out;
  }

  /* ---------- Bilan d'un mois (réel, jusqu'à "upto" inclus) ---------- */
  function monthReal(db, m, upto) {
    const o = { inc: 0, fix: 0, vari: 0, plan: 0, sav: 0 };
    db.tx.forEach(t => {
      if (ymOf(t.date) !== m || (upto && t.date > upto)) return;
      if (t.type === "income") o.inc += t.amount;
      else if (t.type === "save") o.sav += t.amount;
      else if (t.rec) o.fix += t.amount;
      else if (t.x) o.plan += t.amount;
      else o.vari += t.amount;
    });
    return o;
  }
  const spent = (db, m, cat, upto) => r2(db.tx.reduce((a, t) => t.type === "expense" && t.cat === cat && ymOf(t.date) === m && (!upto || t.date <= upto) ? a + t.amount : a, 0));

  /* ---------- Prévision jour par jour jusqu'à "end" (mois inclus) ----------
     opt = {today, end, expCats, incCats, varPct (en %), extra (épargne en plus par mois),
            basis ("habit" : rythme moyen, "budget" : enveloppes ; par défaut, le réglage),
            vari ({cat: montant} : dépenses courantes imposées, pour le simulateur)} */
  function simulate(db, opt) {
    const { today, end, expCats, incCats, varPct = 0, extra = 0, basis = db.settings.basis, vari = null } = opt;
    const cur = ymOf(today), last = atDay(end, 31), goals = new Set(db.goals.map(g => g.id));
    const exp = estimates(db, today, expCats, "expense", basis), inc = estimates(db, today, incCats, "income", basis);
    if (vari) for (const c in vari) if (exp[c]) exp[c] = { ...exp[c], v: Math.max(0, vari[c]) };
    const days = {}; // date -> liste d'événements
    const add = (date, kind, amount, inSav) => (days[date] = days[date] || []).push({ kind, amount, inSav });

    db.tx.forEach(t => {
      if (t.date <= today || t.date > last) return;
      add(t.date, t.type === "income" ? "inc" : t.type === "save" ? "sav" : t.rec ? "fix" : "plan", t.amount, goals.has(t.goal));
    });
    db.rec.forEach(r => occurrences(r, today, last).forEach(d =>
      add(d, r.type === "income" ? "inc" : r.type === "save" ? "sav" : "fix", r.amount, goals.has(r.goal))));

    const k = 1 + varPct / 100, byEnv = basis === "budget";
    const months = range(cur, end);
    months.forEach(m => {
      const n = dim(m), from = m === cur ? +today.slice(8) + 1 : 1, left = n - from + 1;
      // dépenses variables : étalées sur les jours restants
      if (left > 0) {
        let perDay = 0;
        expCats.forEach(c => {
          const e = exp[c]; if (!e.v) return;
          if (m === cur && byEnv && e.src === "enveloppe") {
            const used = db.tx.reduce((a, t) => t.type === "expense" && !t.rec && !t.x && t.cat === c && ymOf(t.date) === m && t.date <= today ? a + t.amount : a, 0);
            perDay += Math.max(0, e.v - used) / left;
          } else perDay += e.v / n;
        });
        if (perDay > 0) for (let d = from; d <= n; d++) add(atDay(m, d), "vari", perDay * k);
      }
      // revenus habituels non déclarés comme récurrents : versés au jour habituel
      incCats.forEach(c => {
        const e = inc[c]; if (!e.v) return;
        if (m === cur && db.tx.some(t => t.type === "income" && !t.rec && t.cat === c && ymOf(t.date) === m)) return;
        const d = atDay(m, e.day);
        add(d <= today ? (today < atDay(m, 31) ? addD(today, 1) : today) : d, "inc", e.v);
      });
      if (extra) add(atDay(m, 31), "sav", extra, true);
    });

    /* Jusqu'à la prochaine paie : ce qui est déjà engagé, et ce qui part d'habitude */
    const soon = addD(today, 45), order = Object.keys(days).sort(), sumOf = (d, ks) => days[d].reduce((a, e) => ks.includes(e.kind) ? a + e.amount : a, 0);
    const big = Math.max(0, ...order.filter(d => d > today && d <= soon).map(d => sumOf(d, ["inc"])));
    const payDate = big > 0 ? order.find(d => d > today && d <= soon && sumOf(d, ["inc"]) >= big / 2) : null;
    const stopAt = payDate || addD(atDay(cur, 31), 1), pay = { date: payDate || null, until: stopAt, commit: 0, vari: 0 };
    order.forEach(d => { if (d < stopAt) { pay.commit += sumOf(d, ["fix", "plan", "sav"]) - sumOf(d, ["inc"]); pay.vari += sumOf(d, ["vari"]); } });
    pay.days = Math.max(1, Math.round((Date.parse(stopAt) - Date.parse(today)) / 864e5));

    let bal = balanceAt(db, today), sav = savingsAt(db, today);
    pay.free = r2(bal - pay.commit); pay.commit = r2(pay.commit); pay.vari = r2(pay.vari);
    const startBal = bal, startSav = sav;
    let low = { date: today, v: bal };
    const rows = [];
    months.forEach(m => {
      const row = { m, real: false, inc: 0, fix: 0, vari: 0, plan: 0, sav: 0 };
      if (m === cur) { const a = monthReal(db, m, today); for (const key in a) row[key] += a[key]; }
      row.todo = { inc: 0, fix: 0, vari: 0, plan: 0, sav: 0 }; // part encore à venir
      for (let d = m === cur ? +today.slice(8) : 1; d <= dim(m); d++) {
        const date = atDay(m, d);
        (days[date] || []).forEach(e => {
          row[e.kind] += e.amount; row.todo[e.kind] += e.amount;
          bal += e.kind === "inc" ? e.amount : -e.amount;
          if (e.kind === "sav" && e.inSav) sav += e.amount;
        });
        if (bal < low.v - 0.005) low = { date, v: r2(bal) };
      }
      for (const key of ["inc", "fix", "vari", "plan", "sav"]) { row[key] = r2(row[key]); row.todo[key] = r2(row.todo[key]); }
      row.out = r2(row.fix + row.vari + row.plan);
      row.end = r2(bal); row.endSav = r2(sav);
      rows.push(row);
    });
    return { rows, low, pay, exp, inc, startBal, startSav, endBal: r2(bal), endSav: r2(sav) };
  }

  function history(db, from, to) {
    return range(from, to).map(m => {
      const a = monthReal(db, m), last = atDay(m, 31);
      for (const key in a) a[key] = r2(a[key]);
      return { m, real: true, ...a, out: r2(a.fix + a.vari + a.plan), end: balanceAt(db, last), endSav: savingsAt(db, last) };
    });
  }

  /* Bilan d'une liste de mois : revenus − dépenses − épargne */
  function bilan(rows) {
    const o = { inc: 0, out: 0, sav: 0 };
    rows.forEach(r => { o.inc += r.inc; o.out += r.out; o.sav += r.sav; });
    return { inc: r2(o.inc), out: r2(o.out), sav: r2(o.sav), net: r2(o.inc - o.out - o.sav) };
  }

  /* Date d'atteinte d'un objectif au rythme des versements prévus */
  function goalPlan(db, g, today, horizon) {
    const now = goalSaved(db, g, today), limit = atDay(addM(ymOf(today), 360), 31), ev = [];
    db.tx.forEach(t => { if (t.type === "save" && t.goal === g.id && t.date > today) ev.push([t.date, t.amount]); });
    const recs = db.rec.filter(r => r.type === "save" && r.goal === g.id);
    recs.forEach(r => occurrences(r, today, limit).forEach(d => ev.push([d, r.amount])));
    ev.sort((a, b) => a[0] < b[0] ? -1 : 1);
    let v = now, atEnd = now, eta = null;
    const stop = atDay(horizon, 31);
    for (const [d, a] of ev) { v += a; if (d <= stop) atEnd = v; if (!eta && g.target && v >= g.target - 0.005) eta = d; }
    const monthly = recs.reduce((a, r) => a + r.amount / r.freq, 0);
    let need = null;
    if (g.due && g.target > now) need = Math.ceil((g.target - now) / Math.max(1, diffM(ymOf(today), g.due)));
    return { now, atEnd: r2(atEnd), eta: now >= g.target && g.target ? today : eta, monthly: r2(monthly), need };
  }

  /* ---------- Détection des opérations qui reviennent ---------- */
  const keyOf = t => t.type + "|" + t.cat + "|" + norm(t.label);
  function suggestions(db, today) {
    const act = activeMonths(db, today), cur = ymOf(today), look = [cur, ...act.slice(0, 4)], groups = {};
    db.tx.forEach(t => {
      if (t.rec || t.x || t.type === "save" || t.date > today || !look.includes(ymOf(t.date))) return;
      if (t.type === "expense" && !norm(t.label)) return;
      if (t.type === "income" && NO_HABIT.includes(t.cat)) return;
      const k = t.type === "income" ? "income|" + t.cat + "|" : keyOf(t);
      (groups[k] = groups[k] || []).push(t);
    });
    const out = [];
    for (const k in groups) {
      if (db.nosug[k]) continue;
      const g = groups[k].sort((a, b) => a.date < b.date ? -1 : 1), ms = new Set(g.map(t => ymOf(t.date)));
      if (ms.size < 3 || g.length !== ms.size) continue;          // une fois par mois, au moins 3 mois
      const a = g.map(t => t.amount).sort((x, y) => x - y), med = a[a.length >> 1], tol = g[0].type === "income" ? 0.35 : 0.15;
      if (a.some(x => Math.abs(x - med) > med * tol)) continue;
      const l = g[g.length - 1], day = +l.date.slice(8);
      let next = atDay(cur, day);
      if (ms.has(cur) || next <= today) next = atDay(addM(cur, 1), day);
      out.push({ key: k, n: ms.size, type: l.type, cat: l.cat, label: l.label, amount: l.amount, day, next });
    }
    return out.sort((a, b) => (b.type === "income") - (a.type === "income") || b.amount - a.amount).slice(0, 6);
  }
  /* Rattache le passé à une récurrente, pour ne pas la compter deux fois (en fixe et en habitude) */
  function linkPast(db, r) {
    let n = 0;
    db.tx.forEach(t => {
      if (t.rec || t.x || t.type !== r.type || t.cat !== r.cat) return;
      const same = norm(t.label) === norm(r.label) && norm(r.label), close = Math.abs(t.amount - r.amount) <= r.amount * 0.05;
      if (r.type === "income" ? true : r.type === "save" ? t.goal === r.goal && close : same || (close && !norm(t.label))) { t.rec = r.id; n++; }
    });
    return n;
  }

  /* Grosses dépenses ponctuelles qui tirent la moyenne vers le haut */
  function outliers(db, today) {
    const ms = activeMonths(db, today), free = db.tx.filter(t => t.type === "expense" && !t.rec && !t.x && ms.includes(ymOf(t.date)));
    const avg = free.reduce((a, t) => a + t.amount, 0) / (ms.length || 1);
    return free.filter(t => t.amount >= 100 && t.amount > avg * 0.25 && !db.nosug["x|" + t.id]).sort((a, b) => b.amount - a.amount).slice(0, 3);
  }
  /* Récurrents mensuels qui ne démarrent que le mois prochain, sans rien pour le mois en cours */
  function lateStart(db, today) {
    const cur = ymOf(today), nextM = addM(cur, 1);
    return db.rec.filter(r => r.freq === 1 && ymOf(r.next) === nextM && !over(r) && !db.nosug["s|" + r.id + "|" + cur] && !db.tx.some(t => ymOf(t.date) === cur && t.type === r.type &&
      (t.rec === r.id || (t.cat === r.cat && Math.abs(t.amount - r.amount) <= r.amount * 0.05))));
  }
  /* Récurrents mensuels comptés plusieurs fois dans le mois en cours : [{r, dates, tx}] */
  function doubles(db, today) {
    const cur = ymOf(today), last = atDay(cur, 31), out = [], seen = new Set();
    db.rec.forEach(r => {
      if (r.freq !== 1 || over(r) || db.nosug["d|" + r.id + "|" + cur]) return;
      const tx = db.tx.filter(t => !seen.has(t.id) && ymOf(t.date) === cur && t.type === r.type && (t.rec === r.id || (r.type === "save" && t.goal === r.goal && t.amount === r.amount)));
      const items = [...tx.map(t => ({ date: t.date, id: t.id })), ...occurrences(r, r.next, last).filter(d => ymOf(d) === cur).map(d => ({ date: d, id: null }))].sort((a, b) => a.date < b.date ? -1 : 1);
      if (items.length > 1) { tx.forEach(t => seen.add(t.id)); out.push({ r, items }); }
    });
    return out;
  }
  /* Ne garde que l'échéance choisie (index dans items) */
  function keepOne(db, dbl, i) {
    const cur = ymOf(dbl.items[0].date);
    dbl.items.forEach((x, j) => { if (j === i) return; if (x.id) db.tx = db.tx.filter(t => t.id !== x.id); });
    if (dbl.items[i].id) { const r = db.rec.find(r => r.id === dbl.r.id); while (r && ymOf(r.next) <= cur) advance(r); }
  }
  const fixedOf = (db, cat) => r2(db.rec.filter(r => r.type === "expense" && r.cat === cat && !over(r)).reduce((a, r) => a + r.amount / r.freq, 0));

  /* ---------- Saisie ---------- */
  const WORDS = {
    alim: "carrefour lidl auchan leclerc intermarche monoprix franprix aldi casino picard boulangerie courses marche superu u",
    loge: "loyer edf engie eau electricite gaz charges syndic foncier ikea leroy castorama habitation",
    transp: "navigo ratp sncf train essence total totalenergies uber bolt peage parking blablacar garage taxi carburant velib auto",
    loisir: "cinema sortie concert jeu steam playstation fnac voyage vacances hotel airbnb musee",
    sante: "pharmacie medecin dentiste docteur mutuelle opticien hopital kine labo",
    resto: "restaurant resto kebab mcdo mcdonald burger pizza cafe deliveroo ubereats sushi tacos dejeuner snack",
    shop: "amazon zara hm uniqlo decathlon vetements chaussures shein vinted zalando nike darty boulanger",
    abo: "netflix spotify free orange sfr bouygues sosh red canal disney prime internet mobile forfait telephone icloud youtube basicfit fitness claude",
    salaire: "salaire paie paye", freelance: "facture mission client"
  };
  function guessCat(db, label, type) {
    const q = norm(label); if (q.length < 2) return null;
    const past = db.tx.filter(t => t.type === type && norm(t.label) && norm(t.label) === q);
    if (past.length) return past.sort((a, b) => a.date < b.date ? 1 : -1)[0].cat;
    for (const c in WORDS) { const inc = c === "salaire" || c === "freelance"; if (inc !== (type === "income")) continue; if (q.split(" ").some(w => WORDS[c].split(" ").includes(w))) return c; }
    return null;
  }
  /* Opérations les plus fréquentes, pour les ressaisir d'un geste */
  function frequent(db, today, type, max = 6) {
    const lo = addM(ymOf(today), -6), g = {};
    db.tx.forEach(t => {
      if (t.type !== type || t.rec || t.x || t.date > today || ymOf(t.date) < lo || !norm(t.label)) return;
      const k = keyOf(t), e = g[k] = g[k] || { n: 0, date: "", cat: t.cat, label: t.label, amount: t.amount };
      e.n++; if (t.date >= e.date) Object.assign(e, { date: t.date, label: t.label, amount: t.amount });
    });
    return Object.values(g).filter(e => e.n > 1).sort((a, b) => b.n - a.n || (a.date < b.date ? 1 : -1)).slice(0, max);
  }
  const parseAmount = s => { const n = parseFloat(str(s).replace(/[\s\u202f\u00a0]/g, "").replace(",", ".")); return Number.isFinite(n) ? r2(n) : 0; };

  return { iso, ymOf, dim, addM, diffM, atDay, addD, range, isDate, uid, r2, norm, fix, effect, balanceAt, goalSaved, savingsAt, openFor, advance, over, occurrences, toTx, postDue, waiting, activeMonths, estimates, monthReal, spent, simulate, history, bilan, goalPlan, outliers, lateStart, doubles, keepOne, fixedOf, suggestions, linkPast, guessCat, frequent, parseAmount };
})();
if (typeof module !== "undefined") module.exports = Core;
