/* European Empire — routes commerciales négociées entre chefs d'État (parties v >= V_ROUTE ; une partie solo plus ancienne les reçoit à la reprise, o.srt).
   Le joueur règle tout : ce qu'il donne, ce qu'il reçoit, le transport, le rythme et la durée. Le dirigeant accepte, refuse ou fait une contre-proposition.
   Une route signée fait partir des convois tout seuls : ils portent la marchandise de a chez b et rapportent celle de b. Un ennemi peut les piller, une escorte les protège.
   S.accords : { id, a, b, gr, give, tr, take, tp, ry, du, t0, fin, next, cv, n, ma, mb, bl, mort }. a donne give de gr, b rend take de tr.
   À charger après heurts et essai, avant ordres. */
'use strict';
const V_ROUTE = 45;
const TRANSPORTS = {
  terre: { nom: ['À dos d’homme', 'Cheval de bât', 'Charrette', 'Chariot bâché', 'Coche', 'Diligence', 'Camion', 'Poids lourd'], era: 0, cap: [50, 75, 100, 150, 150, 200, 300, 400], vit: [1.3, 1.7, 1.8, 1.9, 2.3, 2.7, 3.2, 3.6] },
  mer: { nom: ['', 'Navire', 'Navire', 'Navire', 'Navire', 'Navire', 'Vapeur', 'Cargo'], era: 1, cap: [0, 100, 150, 200, 250, 300, 400, 500], vit: [0, 2, 2.1, 2.2, 2.4, 2.6, 2.9, 3.1] },
  rail: { nom: ['', '', '', '', '', 'Train à vapeur', 'Train électrique', 'Train rapide'], era: 5, cap: [0, 0, 0, 0, 0, 350, 450, 500], vit: [0, 0, 0, 0, 0, 3.6, 4.4, 6], cout: { wood: 200, gold: 150 } },
  air: { nom: ['', '', '', '', '', '', '', 'Avion-cargo'], era: 7, cap: [0, 0, 0, 0, 0, 0, 0, 250], vit: [0, 0, 0, 0, 0, 0, 0, 7] },
};
const RYTHMES = [45, 90, 180], DUREES = [300, 600, 1200, 0]; // secondes ; 0 : sans limite
const VALEUR = { food: 1, wood: 1, stone: 1.3, gold: 1.5, fer: 1.6, charbon: 1.6, petrole: 1.9 };
const MAX_CONVOIS = 4, MANQUES = 3, CLES_ROUTE = ['gr', 'give', 'tr', 'take', 'tp', 'ry', 'du'];
/* Un ordinateur dépense tout ce qu'il gagne : ses livraisons se font donc à crédit, dans une limite, et il rembourse dès que ses greniers le permettent. Un joueur ne livre que ce qu'il a. */
const creditRoute = (p) => (p.ai ? 60 + 40 * p.era : 0), dette = (p, r) => (p.dt && p.dt[r]) || 0;
const dispo = (p, r) => p[r] + Math.max(0, creditRoute(p) - dette(p, r)); // ce qu'il peut charger maintenant
const promis = (S, p, r) => routesDe(S, p.i).reduce((s, q) => s + (q.a === p.i && q.gr === r ? q.give : q.b === p.i && q.tr === r ? q.take : 0), 0);
const libreRoute = (S, p, r) => Math.floor(Math.max(0, Math.max(0, p[r] - 60) * 0.5 + creditRoute(p) - promis(S, p, r)) / 25) * 25; // ce qu'il ose promettre par convoi
const charge = (p, r, n) => { const k = Math.min(p[r], n); p[r] -= k; if (n > k) { const D = p.dt || (p.dt = {}); D[r] = dette(p, r) + n - k; } };
const dureeTxt = (s) => (s ? s / 60 + ' min' : 'sans limite'), rythmeTxt = (s) => (s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) : ''));
{ // ce que disent les dirigeants à propos des routes
  const T = {
    fier: { route: 'Ouvrons une route entre nos deux peuples. Voici mes conditions.', signe: 'La route est ouverte. Que nos marchands partent la tête haute.', contre: 'L’idée est digne, pas les termes. Voici les miens.', essai: 'Je te connais mal encore. Commençons par une courte période.', stock: 'Je ne promets que ce que j’ai. Voyons autre chose.', assez: 'Assez marchandé pour aujourd’hui. Reviens plus tard.', rompt: 'Tu fermes la route ? Nos marchands s’en souviendront.' },
    flegme: { route: 'Une ligne régulière entre nous serait fort civilisée. Jetez un œil à ceci.', signe: 'Parfait. Les convois partiront à l’heure, cela va de soi.', contre: 'Presque. Permettez-moi quelques retouches.', essai: 'Disons une période d’essai. Rien de personnel.', stock: 'Nos entrepôts ne suivraient pas. Puis-je suggérer ceci ?', assez: 'Nous tournons en rond, et mon thé refroidit. Une autre fois.', rompt: 'Vous fermez la ligne ? Quel dommage pour tout le monde.' },
    ruse: { route: 'Une route, deux bourses qui se remplissent. Lis bien les petites lignes.', signe: 'Conclu. L’or aime les routes sûres.', contre: 'Tu commences bas, c’est de bonne guerre. Voici mon prix.', essai: 'La confiance se loue avant de s’acheter. Essayons un moment.', stock: 'Je pourrais te mentir sur mes réserves. Prends plutôt ceci.', assez: 'À trop tirer sur la corde, on perd le marché. Plus tard.', rompt: 'Tu romps ? J’avais déjà prévu un autre acheteur.' },
    fer: { route: 'Une liaison régulière, des quantités fixes. Voici le contrat.', signe: 'Signé. Les convois partiront à la minute.', contre: 'Les chiffres sont à revoir. Voici les bons.', essai: 'D’abord une période d’essai. Ensuite, nous jugerons.', stock: 'Nos stocks ne le permettent pas. Autre proposition.', assez: 'La discussion est close pour l’instant.', rompt: 'Contrat rompu. C’est noté.' },
    sage: { route: 'Une route relie mieux les peuples qu’un discours. Regarde mon offre.', signe: 'Que cette route profite aux deux rives.', contre: 'La balance penche encore. Remettons-la droite.', essai: 'Un jeune arbre se plante avant de compter ses fruits. Commençons court.', stock: 'Nos réserves ne suffiraient pas. Que dis-tu de ceci ?', assez: 'La patience a ses limites, même la mienne. Reviens plus tard.', rompt: 'Une route fermée laisse deux peuples plus pauvres.' },
  };
  for (const v in T) Object.assign(VOICES[v], T[v]);
}
const allure = (c) => Math.min(c.v, c.lim ?? 99); // vitesse du moment : une brèche l'arrête (commerce_raids.js)
const routesDe = (S, i) => (S.accords || []).filter((r) => !r.mort && (i === undefined || r.a === i || r.b === i));
const maxRoutes = (p) => 2 + Math.floor(p.era / 2);
const capRoute = (S, a, b, tp) => { const T = TRANSPORTS[tp], e = Math.min(S.players[a].era, S.players[b].era); return e < T.era ? 0 : T.cap[e]; };
const resRoute = (S, a, b) => RES.concat(S.cles ? CLES.filter((k) => cleUtile(S.players[a], k) && cleUtile(S.players[b], k)) : []); // ce que les deux pays savent utiliser

{
  const P = Sim.prototype, tickHeurts = P.tickHeurts, updateVis = P.updateVis, save = P.save, load = Sim.load;
  Object.defineProperty(P, 'routesOk', { get() { return this.o.v >= V_ROUTE || !!this.o.srt; } });
  Object.assign(P, {
    updateVis() { // un convoi du joueur éclaire son chemin ; la simulation ne lit pas cette carte, l'écran seul s'en sert
      updateVis.call(this); const H = this.human, n = this.n, v = this.vis; if (H < 0 || !this.accords || !this.accords.length || this.players[H].mods.sat) return;
      for (const r of this.accords) if (r.a === H || r.b === H) for (const c of r.cv) { const [x, z] = posConvoi(c, c.s), R = 5; for (let j = Math.max(0, Math.floor(z - R)); j <= Math.min(n - 1, Math.floor(z + R)); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(n - 1, Math.floor(x + R)); i++) if ((i + 0.5 - x) * (i + 0.5 - x) + (j + 0.5 - z) * (j + 0.5 - z) <= R * R) v[j * n + i] = 2; }
    },
    tickHeurts() { tickHeurts.call(this); if (this.accords) { for (const p of this.players) if (p.dt && p.ai) for (const r in p.dt) { const k = Math.min(p.dt[r], Math.max(0, p[r] - 40)); if (k > 0) { p[r] -= k; p.dt[r] -= k; } } if (this.accords.length) this.tickRoutes(); } }, // une fois par seconde
    save() { const d = save.call(this); if (this.accords) d.accords = this.accords; return d; },
    /* d'où part et où arrive un convoi : [bâtiment de a, bâtiment de b], ou le motif du refus */
    escales(a, b, tp) {
      const T = TRANSPORTS[tp], A = this.players[a], B = this.players[b], W = this.world; if (A.era < T.era || B.era < T.era) return 'Époque requise pour les deux pays : ' + ERAS[T.era].name;
      const de = (o, t) => { const L = []; for (const q of this.blds.values()) if (q.o === o && q.p >= 1 && t.includes(q.t)) L.push(q); return L; }, paire = (X, Y, ok) => { let r = null, bd = 1e9; for (const x of X) for (const y of Y) { const d = MM.hypot(x.x - y.x, x.z - y.z); if (d < bd && ok(x, y)) { bd = d; r = [x, y]; } } return r; };
      if (tp === 'mer') { const X = de(a, ['port']), Y = de(b, ['port']); if (!X.length) return 'Il te faut un port'; if (!Y.length) return 'Ce pays n’a pas de port'; const Z = new Map(); for (const q of X.concat(Y)) Z.set(q.id, this.zonePort(q)); return paire(X, Y, (x, y) => Z.get(x.id) > 0 && Z.get(x.id) === Z.get(y.id)) || 'Vos ports ne donnent pas sur la même mer'; }
      if (tp === 'air') { const X = de(a, ['aerodrome']), Y = de(b, ['aerodrome']); if (!X.length) return 'Il te faut un aérodrome'; if (!Y.length) return 'Ce pays n’a pas d’aérodrome'; return paire(X, Y, () => true); }
      const lieu = (o) => { const M = de(o, ['marche']); return M.length ? M : de(o, ['halle']); }, zone = (q) => { const s = this.freeSpot(q, q.x, q.z + q.s); return W.zoneAt(s[0], s[1]); }, X = lieu(a), Y = lieu(b); if (!X.length || !Y.length) return 'Il faut un marché ou un centre dans chaque pays'; const Z = new Map(); for (const q of X.concat(Y)) Z.set(q.id, zone(q));
      return paire(X, Y, (x, y) => Z.get(x.id) > 0 && Z.get(x.id) === Z.get(y.id)) || 'Aucun passage par la terre';
    },
    /* chemin complet d'un convoi, ou null s'il est coupé */
    trajet(r) {
      const E = this.escales(r.a, r.b, r.tp); if (typeof E === 'string') return null; const [x, y] = E, W = this.world; if (r.tp === 'air') return [[x.x, x.z], [y.x, y.z]];
      if (r.tp === 'mer') { const s = this.placeMer(x, y.x, y.z), e = this.placeMer(y, x.x, x.z); if (!s || !e) return null; const c = [Math.floor(e[0]), Math.floor(e[1])], Q = W.path(s[0], s[1], [c[0], c[1], c[0], c[1]], 1, r.a, this.own, false, 2); return Q.ok ? [s, ...Q] : null; }
      const s = this.freeSpot(x, y.x, y.z), e = this.freeSpot(y, x.x, x.z), c = [Math.floor(e[0]), Math.floor(e[1])], own = (id) => { const b = this.blds.get(id); return !!b && (b.o === r.a || b.o === r.b); }, L = [s]; // les deux pays ouvrent leurs portes
      const c4 = [c[0], c[1], c[0], c[1]], suit = () => { L.length = 1; for (let k = 0; k < 14; k++) { const q = L[L.length - 1], Q = W.path(q[0], q[1], c4, 1, r.a, own); for (const p of Q) L.push(p); if (Q.ok) return L; if (!Q.length) return null; } return null; }; // longue route : par étapes
      W.reachable(s[0], s[1], c4, 1); const G0 = []; // les zones d'abord, sur la vraie carte ; puis on contourne les sites anciens, si c'est possible
      for (const q of this.cairns) for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const i = Math.floor(q.x) + a, j = Math.floor(q.z) + b, m = j * W.n + i; if (i > 0 && j > 0 && i < W.n && j < W.n && !W.solid[m]) { W.solid[m] = 1; G0.push(m); } }
      const P = suit(); for (const m of G0) W.solid[m] = 0; return P || suit();
    },
    signeRoute(a, b, d) { // d vu de a
      const r = { id: this.nextId++, a, b, t0: this.t, fin: d.du ? this.t + d.du : 0, next: this.t + 3, cv: [], n: 0, ma: 0, mb: 0, bl: 0 }; for (const k of CLES_ROUTE) r[k] = d[k]; (this.accords = this.accords || []).push(r); this.ev.push({ k: 'route', f: 'signe', r }); return r;
    },
    finRoute(r, how, par) { // les convois déjà partis finissent leur voyage, sauf en cas de guerre
      if (r.mort) return; r.mort = how; this.ev.push({ k: 'route', f: 'fin', r, how, par }); if (how === 'guerre' || how === 'vaincu') r.cv = [];
    },
    departRoute(r) {
      const p = this.players[r.a], q = this.players[r.b], R = resRoute(this, r.a, r.b); if (!R.includes(r.gr) || !R.includes(r.tr)) return this.finRoute(r, 'perime'); // une matière que l'un des deux n'utilise plus
      const P = this.trajet(r); if (!P) { if (++r.bl === 1) this.ev.push({ k: 'route', f: 'coupee', r }); if (r.bl > 4) this.finRoute(r, 'coupee'); return; } r.bl = 0;
      const n = Math.floor(Math.min(r.give, dispo(p, r.gr))); if (n < r.give * 0.5) { r.ma++; this.ev.push({ k: 'route', f: 'manque', r, o: r.a }); if (r.ma >= MANQUES) { addOp(this, r.b, r.a, -12); this.finRoute(r, 'defaut', r.a); } return; }
      r.ma = 0; charge(p, r.gr, n); let l = 0; for (let i = 1; i < P.length; i++) l += MM.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      const e = Math.min(p.era, q.era); r.P = P; r.cv.push({ id: this.nextId++, P, l, s: 0, v: TRANSPORTS[r.tp].vit[Math.max(TRANSPORTS[r.tp].era, e)], e, w: n, wr: r.gr, re: 0, ts: this.t, va: n * VALEUR[r.gr] });
    },
    tickRoutes() {
      const mur = []; for (const r of this.accords) {
        const p = this.players[r.a], q = this.players[r.b]; if (!r.mort) { if (!p.alive || !q.alive) this.finRoute(r, 'vaincu'); else if (this.rel[r.a][r.b] === 0) this.finRoute(r, 'guerre'); }
        if (!r.mort && r.fin && this.t >= r.fin) this.finRoute(r, 'terme');
        if (!r.mort && this.t >= r.next) { r.next = this.t + r.ry; if (r.cv.length < MAX_CONVOIS) this.departRoute(r); }
        for (const c of r.cv) {
          c.s = Math.min(c.l, c.s + allure(c)); c.ts = this.t; if (r.tp !== 'air' && this.pille(r, c)) { c.out = 1; continue; } if (c.s < c.l) continue;
          if (!c.re) { q[c.wr] += c.w; c.re = 1; c.s = 0; const n = Math.floor(Math.min(r.take, dispo(q, r.tr))); c.wr = r.tr; if (n < r.take * 0.5) { c.w = 0; if (!r.mort) { r.mb++; this.ev.push({ k: 'route', f: 'manque', r, o: r.b }); if (r.mb >= MANQUES) { addOp(this, r.a, r.b, -12); this.finRoute(r, 'defaut', r.b); } } } else { charge(q, r.tr, n); c.w = n; r.mb = 0; c.va += n * VALEUR[r.tr]; } }
          else { c.out = 1; p[c.wr] += c.w; r.n++; const g = c.w ? this.gainRoute(c) : 0; p.gold += g; q.gold += g; addOp(this, r.a, r.b, 1.5); addOp(this, r.b, r.a, 1.5); this.ev.push({ k: 'route', f: 'livre', r, g, x: c.P[0][0], z: c.P[0][1] }); }
        }
        r.cv = r.cv.filter((c) => !c.out); if (r.mort && !r.cv.length) mur.push(r);
      } if (mur.length) this.accords = this.accords.filter((r) => !mur.includes(r));
    },
    gainRoute(c) { return Math.round(c.va * 0.09 * clamp(0.6 + c.l / 90, 0.6, 1.8)); }, // bénéfice en or pour chacun : la marchandise compte, la distance aussi
    pille(r, c) { // un ennemi de l'un des deux pays s'empare d'un convoi sans escorte
      const [x, z] = posConvoi(c, c.s); let v = null, vd = 3, garde = false; const mer = r.tp === 'mer';
      this.near(x, z, 5, (u) => { const D = UD(u); if (!D.atk || D.cls === 'work' || D.cls === 'air' || u.hp <= 0 || u.gar) return; const d = MM.hypot(u.x - x, u.z - z); if (d > 5) return; if (u.o === r.a || u.o === r.b) { garde = true; return; } if (estNavire(u) === mer && d < vd && (this.foe(u.o, r.a) || this.foe(u.o, r.b))) { vd = d; v = u; } });
      if (!v || garde) return false; this.players[v.o][c.wr] += c.w; this.ev.push({ k: 'route', f: 'pille', r, par: v.o, w: c.w, res: c.wr, x, z }); return true;
    },
  });
  Sim.load = function (...a) { const S = load.apply(this, a); if (S) { if (a[0].accords) S.accords = a[0].accords; if (S.o.v < V_ROUTE) S.o.srt = 1; } return S; }; // sauvegardes solo
}
/* point du trajet à la distance s, compté depuis a à l'aller et depuis b au retour ; rend aussi le sens de marche */
function posConvoi(c, s) {
  const P = c.P; let d = clamp(c.re ? c.l - s : s, 0, c.l), i = 1; for (; i < P.length; i++) { const x = P[i][0] - P[i - 1][0], z = P[i][1] - P[i - 1][1], L = MM.hypot(x, z); if (d <= L || i === P.length - 1) { const t = L ? Math.min(1, d / L) : 0, k = c.re ? -1 : 1; return [P[i - 1][0] + x * t, P[i - 1][1] + z * t, x * k, z * k]; } d -= L; } return [P[0][0], P[0][1], 0, 1];
}
/* ---------- négociation ---------- */
const memeRoute = (x, y) => CLES_ROUTE.every((k) => x[k] === y[k]);
const envie = (S, p, r) => VALEUR[r] * clamp(1.25 - (0.5 * p[r]) / (300 + 150 * p.era), 0.75, 1.25); // une réserve pleine rend la matière moins précieuse
const gainOffre = (S, p, d) => (d.give * envie(S, p, d.gr)) / (d.take * envie(S, p, d.tr)); // ce que l'offre rapporte à p, qui reçoit give et rend take
function seuilRoute(S, p, j, d) { // rapport que p exige pour signer avec j
  const L = leaderOf(p), op = p.op[j]; return clamp(1.04 + L.greed * 0.26 - op / 260 + tension(S, p.i, j) / 160 - (S.rel[p.i][j] === 2 ? 0.08 : 0) + (op < 0 && (!d.du || d.du > 600) ? 0.08 : op > 25 && (!d.du || d.du > 600) ? -0.04 : 0), 0.85, 1.9);
}
/* pourquoi cette route est impossible, ou '' ; vu de a */
function empecheRoute(S, a, b, d, sauf) {
  const A = S.players[a], B = S.players[b], T = TRANSPORTS[d.tp]; if (S.rel[a][b] === 0) return 'Pas de route entre deux pays en guerre.'; const E = S.escales(a, b, d.tp); if (typeof E === 'string') return E + '.';
  const n = (i) => routesDe(S, i).filter((r) => r.id !== sauf).length; if (n(a) >= maxRoutes(A)) return 'Tu tiens déjà ' + maxRoutes(A) + ' routes, le maximum à ton époque.'; if (n(b) >= maxRoutes(B)) return 'Toutes nos routes sont déjà prises.';
  const cap = capRoute(S, a, b, d.tp); if (d.give > cap || d.take > cap) return 'Un convoi porte ' + cap + ' au plus.'; if (dispo(A, d.gr) < d.give) return 'Tu n’as pas de quoi charger le premier convoi.'; const vieux = S.accords && S.accords.find((r) => r.id === sauf); if (T.cout && !(vieux && vieux.tp === d.tp) && !S.can(A, coutRoute(d))) return 'Il te faut ' + T.cout.wood + ' bois et ' + T.cout.gold + ' or pour poser la voie, en plus du premier convoi.'; return '';
}
const coutRoute = (d) => { const c = { ...(TRANSPORTS[d.tp].cout || {}) }; c[d.gr] = (c[d.gr] || 0) + d.give; return c; };
function conclutRoute(S, a, b, d, sauf) { // paie la voie, ferme l'ancienne route renégociée, ouvre la nouvelle
  const v = sauf && routesDe(S, a).find((r) => r.id === sauf && (r.a === b || r.b === b)), T = TRANSPORTS[d.tp]; if (T.cout && !(v && v.tp === d.tp)) S.pay(S.players[a], T.cout); if (v) S.finRoute(v, 'renego'); addOp(S, b, a, 5); addOp(S, a, b, 5); return S.signeRoute(a, b, d);
}
/* contre-proposition de p à l'offre d de j ; rend [termes, réplique], ou null s'il n'y a rien à bâtir */
function contreRoute(S, p, j, d, marge) {
  const c = { ...d }, cap = capRoute(S, j, p.i, d.tp), libre = (r) => libreRoute(S, p, r); let cle = 'contre';
  if (libre(c.tr) < c.take) { cle = 'stock'; if (libre(c.tr) >= 25) c.take = libre(c.tr); else { const o = resRoute(S, j, p.i).filter((r) => r !== c.gr && libre(r) >= 50).sort((x, y) => p[y] / VALEUR[y] - p[x] / VALEUR[x])[0]; if (!o) return null; c.take = clamp(Math.round((c.take * VALEUR[c.tr]) / VALEUR[o] / 25) * 25, 25, Math.min(cap, libre(o))); c.tr = o; } }
  if (p.op[j] < -20 && (!c.du || c.du > 300)) { c.du = 300; if (cle === 'contre') cle = 'essai'; }
  const s = seuilRoute(S, p, j, c) + marge; if (gainOffre(S, p, c) < s) {
    const veut = Math.ceil((s * c.take * envie(S, p, c.tr)) / envie(S, p, c.gr) / 25) * 25; if (veut <= Math.min(cap, Math.max(c.give * 2, c.give + 50))) c.give = veut; else { const t = Math.floor((c.give * envie(S, p, c.gr)) / (s * envie(S, p, c.tr)) / 25) * 25; if (t < 25) return null; c.take = t; }
  } return [c, cle];
}
function dipRoute(S, from, to, d, sauf) { // from propose à to ; rend { ok, text, contre }
  const p = S.players[to], me = S.players[from], dit = (k, ok) => ({ ok: !!ok, text: dipSay(S, p, k, from), key: k }), non = empecheRoute(S, from, to, d, sauf); if (non) return { ok: false, text: non };
  if (!p.ai) return mail(S, from, to, 'route', 'route', { ...vuDe(d), sauf: sauf || 0 }) ? { ok: true, text: 'Ton offre est partie. Réponse attendue de ' + (p.nj || stateName(p)) + '.' } : { ok: false, text: 'Ton message précédent attend encore sa réponse.' };
  const N = p.nego || (p.nego = {}), op = p.op[from]; let n = N[from]; if (!n || S.t - n.t > 120) n = N[from] = { n: 0, t: S.t, c: null, ban: 0 }; if (S.t < n.ban) return dit('assez');
  const signe = () => { delete N[from]; conclutRoute(S, from, to, d, sauf); return dit('signe', 1); }, tenu = n.c && memeRoute(n.c, d) && libreRoute(S, p, d.tr) >= d.take; if (tenu) return signe();
  if (op < -60) { addOp(S, to, from, -1); return dit('no'); }
  const vexe = gainOffre(S, p, d) < 0.45; n.t = S.t; const q = contreRoute(S, p, from, d, -0.02 * Math.min(3, n.n)); if (q && memeRoute(q[0], d)) return signe(); // il cède un peu à chaque tour
  const pat = 4 + (op > 25 ? 1 : 0) - (leaderOf(p).greed > 0.6 ? 1 : 0); if (vexe) addOp(S, to, from, -2); if (++n.n >= pat) { n.ban = S.t + 60; n.c = null; addOp(S, to, from, -2); return dit('assez'); }
  const o = contreRoute(S, p, from, d, 0.1 - 0.03 * Math.min(3, n.n)); if (!o) return dit(q === null && !vexe ? 'no' : 'poor'); if (memeRoute(o[0], d)) return signe(); n.c = o[0]; const r = dit(vexe ? 'poor' : o[1]); r.contre = { ...o[0] }; return r;
}
const vuDe = (d) => ({ gr: d.tr, give: d.take, tr: d.gr, take: d.give, tp: d.tp, ry: d.ry, du: d.du }); // les mêmes termes, vus de l'autre côté
{
  const avant = dipAnswer;
  dipAnswer = function (S, m, ok) {
    if (m.kind !== 'route') return avant(S, m, ok); const H = m.to ?? S.human, p = S.players[m.from], d = vuDe(m); m.done = 1; S.inbox = S.inbox.filter((x) => x !== m); if (!p.alive) return '';
    const non = ok ? empecheRoute(S, m.from, H, d, m.sauf) || (S.players[H][m.gr] < m.give ? 'Tu n’as pas de quoi charger le premier convoi.' : '') : ''; if (!p.ai) S.ev.push({ k: 'rep', a: m.from, de: H, kind: 'route', ok: ok && !non });
    if (!ok || non) { if (p.ai && !ok) (p.nego || (p.nego = {}))[H] = { n: 0, t: S.t, c: { gr: m.gr, give: m.give, tr: m.tr, take: m.take, tp: m.tp, ry: m.ry, du: m.du }, ban: 0 }; return non ? 'Cette route n’est pas possible pour l’instant.' : dipSay(S, p, 'no', H); } // l'offre refusée reste valable un moment
    conclutRoute(S, m.from, H, d, m.sauf); return dipSay(S, p, 'signe', H);
  };
  const pense = dipThink;
  dipThink = function (S, p) { pense(S, p); if (S.routesOk && !p.garde && !S.o.essai) aiRoute(S, p); };
}
/* L'ordinateur cherche lui aussi des partenaires, humains ou non. */
function aiRoute(S, p) {
  if (p.rtT === undefined) p.rtT = S.t + 100 + p.i * 23; if (S.t < p.rtT) return; p.rtT = S.t + 90 + S.rng.range(0, 70); if (routesDe(S, p.i).length >= Math.min(3, maxRoutes(p))) return;
  const Q = S.players.filter((q) => q !== p && q.alive && !q.garde && S.rel[p.i][q.i] > 0 && p.op[q.i] > -45 && tension(S, p.i, q.i) < 8 && routesDe(S, q.i).length < maxRoutes(q) && !routesDe(S, p.i).some((r) => r.a === q.i || r.b === q.i)); if (!Q.length) return; const q = S.rng.pick(Q); if (!q.ai && (S.t < (q.mailG || 0) || S.inbox.some((m) => (m.to ?? S.human) === q.i))) return;
  const M = Object.keys(TRANSPORTS).filter((t) => capRoute(S, p.i, q.i, t) > 0 && (!TRANSPORTS[t].cout || (p.gold > 700 && p.wood > 700)) && typeof S.escales(p.i, q.i, t) !== 'string'); if (!M.length) return; const tp = S.rng.pick(M);
  const R = resRoute(S, p.i, q.i), gr = R.slice().sort((a, b) => p[b] / VALEUR[b] - p[a] / VALEUR[a])[0], tr = R.filter((r) => r !== gr && (!q.ai || libreRoute(S, q, r) >= 25)).sort((a, b) => p[a] / VALEUR[a] - p[b] / VALEUR[b])[0]; if (!tr || libreRoute(S, p, gr) < 25) return;
  const cap = capRoute(S, p.i, q.i, tp), op = p.op[q.i]; const d = { gr, give: clamp(Math.floor((50 + 25 * p.era) / 25) * 25, 25, Math.min(cap, libreRoute(S, p, gr))), tr, take: 25, tp, ry: S.rng.pick([90, 180]), du: op > 25 ? 1200 : op > 0 ? 600 : 300 };
  const s = 1 / seuilRoute(S, p, q.i, d); d.take = clamp(Math.round((d.give * envie(S, p, gr)) / (s * envie(S, p, tr)) / 25) * 25, 25, cap); if (empecheRoute(S, p.i, q.i, d)) return;
  if (!q.ai) { mail(S, p.i, q.i, 'route', 'route', vuDe(d)); return; } if (gainOffre(S, q, d) >= seuilRoute(S, q, p.i, d) - 0.25 && libreRoute(S, q, tr) >= d.take) conclutRoute(S, p.i, q.i, d);
}
