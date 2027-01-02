/* European Empire — chemins de commerce prévus et péages, côté écran : sentier sur le terrain, tracé sur les cartes, poste de péage, réglage. Aucune règle ici.
   Seules les parties déjà explorées d'un chemin se voient. À charger après commerce_raids_vues, avant clavier et main. */
'use strict';
const Pistes = {
  vue: new WeakMap(),
  /* chemins utiles au joueur : les siens, et ceux qui passent près de chez lui ; refait toutes les 2 s */
  liste(S, neuf) {
    if (!S.pistesOk || !S.pistes || S.human < 0) return []; const t = performance.now(), m = this.vue.get(S); if (m && !neuf && t < m.t && m.p === S.pistes) return m.L; const H = S.human, W = S.world, n = S.n, L = [];
    for (const q of S.pistes) { if (!q.P) continue; const moi = q.a === H || q.b === H, v = moi ? null : S.passage(H, q.a, q.b), g = (S.peages || []).some((e) => e.a === q.a && e.b === q.b && e.o === H); if (!moi && !v && !g) continue; const de = m && m.L.find((e) => e.q === q && e.P === q.P), T = de ? de.T : Voie.trace(W, q.P, false); let k = 0; const C = T.q.map((p) => { const c = S.vis[clamp(Math.floor(p[2]), 0, n - 1) * n + clamp(Math.floor(p[0]), 0, n - 1)] ? 1 : 0; k += c; return c; }); L.push({ q, P: q.P, moi, v, T, C, k, route: routesDe(S, q.a).some((r) => routeSol(r) && (r.a === q.b || r.b === q.b) && r.P) }); }
    this.vue.set(S, { t: t + 2000, L, p: S.pistes }); return L;
  },
  sentier(l, era) { // deux ornières dans l'herbe, et une borne de loin en loin
    const g = new GB(), q = l.T.q, c = era > 4 ? 0x6f6656 : 0x7a6244; let d = 3; for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1]; d += b[5] - a[5]; if (!l.C[i] || a[4] || b[4]) continue; const cap = Math.atan2(b[0] - a[0], b[2] - a[2]), x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, L = Math.hypot(b[0] - a[0], b[2] - a[2]);
      for (const k of [-0.15, 0.15]) g.box(0.085, 0.05, L * 1.06, x + Math.cos(cap) * k, Math.max(a[1], b[1]) - 0.034, z - Math.sin(cap) * k, c, { m: 'dirt', ry: cap }); if (d > 9) { d = 0; const X = x + Math.cos(cap) * 0.42, Z = z - Math.sin(cap) * 0.42; g.box(0.13, 0.42, 0.1, X, a[1] - 0.08, Z, 0xcfc7b4, { m: 'stone', taper: 0.8, ry: cap }); g.box(0.135, 0.06, 0.105, X, a[1] + 0.18, Z, 0xb5433a, { m: 'plank', ry: cap }); } } return g.build();
  },
  poste(era, hex, non) { // dans son repère : le chemin suit z, la cabane est à droite. non : barrière levée, on passe sans payer
    const g = new GB(), bois = { m: 'plank' }, mur = era > 5 ? { m: 'concrete' } : { m: era > 2 ? 'stone' : 'boisT' }, cm = era > 5 ? 0xd8d4c8 : era > 2 ? 0xb8ab94 : 0x8a6644, X = 1.05;
    g.box(0.86, 0.5, 0.86, X, -0.44, 0, 0x8d8576, { m: 'stone' }); g.box(0.68, 0.72, 0.68, X, 0.05, 0, cm, mur); g.box(0.2, 0.42, 0.02, X, 0.06, 0.35, 0x4a3526, bois); g.box(0.02, 0.2, 0.26, X - 0.35, 0.4, 0, era > 4 ? 0x35515e : 0x2c221a, bois);
    if (era > 5) { g.box(0.96, 0.08, 0.96, X, 0.77, 0, 0x6d7276, { m: 'metal' }); } else { const t = era > 2 ? 0x9a4a35 : 0xb59a5c; for (let k = 0; k < 4; k++) g.box(0.92 - k * 0.22, 0.11, 0.92 - k * 0.1, X, 0.77 + k * 0.1, 0, t, { m: era > 2 ? 'tile' : 'thatch' }); }
    for (const x of [-0.62, 0.56]) g.box(0.1, 0.52, 0.1, x, -0.12, 0, era > 5 ? 0xe8e4da : 0x6b4e35, era > 5 ? { m: 'metal' } : bois);
    const n = 6, A = non ? 1.15 : 0, px = (t) => 0.56 - Math.cos(A) * 1.18 * t, py = (t) => 0.36 + Math.sin(A) * 1.18 * t; for (let k = 0; k < n; k++) g.limb(px(k / n), py(k / n), 0, px((k + 1) / n), py((k + 1) / n), 0, 0.034, 0.034, k & 1 ? 0xf0ece0 : 0xb8342c, { seg: 6, ...bois });
    g.cyl(0.022, 0.028, 1.5, X + 0.3, 0.7, -0.3, 0x6b4e35, { seg: 6, ...bois }); g.box(0.02, 0.3, 0.52, X + 0.3, 1.86, -0.02, hex, { m: 'cloth' }); return g.build();
  },
  trait(x, X, Y, L, k) { // tracé pointillé sur une carte ; déjà doublé par une route signée : rien
    x.save(); x.lineCap = 'round'; for (const [w, t] of [[3.2 * k, 'rgba(16,19,28,.55)'], [1.6 * k, '#f3dfae']]) { x.strokeStyle = t; x.lineWidth = w; x.setLineDash([0.1, 4.2 * k]); x.beginPath(); for (const l of L) { if (l.route) continue; let on = 0; l.T.q.forEach((p, i) => { if (!l.C[i]) { on = 0; return; } if (i % 3 && on && i < l.T.q.length - 1) return; x[on ? 'lineTo' : 'moveTo'](X(p[0], p[2]), Y(p[0], p[2])); on = 1; }); } x.stroke(); } x.restore();
  },
  signes(x, X, Y, S, k) { // une pièce à la couleur de celui qui prélève
    for (const g of S.peages || []) { const H = S.human; if (g.o !== H && g.a !== H && g.b !== H) continue; if (!S.vis[Math.floor(g.z) * S.n + Math.floor(g.x)]) continue; const a = X(g.x, g.z), b = Y(g.x, g.z); for (const [r, t] of [[5.2, '#10131c'], [4.4, '#ffd05a'], [2.5, vif(g.o)]]) { x.fillStyle = t; x.beginPath(); x.arc(a, b, r * k, 0, 7); x.fill(); } }
  },
};
{
  const R = Renderer.prototype, voies = R.voies;
  R.voies = function (K) {
    voies.call(this, K); const S = this.S; if (!S.pistesOk) return; const M = K.pi || (K.pi = { s: new Map(), p: new Map(), t: 0 }), ote = (D, k) => { const m = D.get(k).m; this.scene.remove(m); m.geometry.dispose(); D.delete(k); }, met = (geo) => { const m = new T3.Mesh(geo, this.mat); m.receiveShadow = true; this.scene.add(m); return m; };
    if (performance.now() < M.t && M.g === S.peages && M.d === S.pistes) return; M.t = performance.now() + 700; M.g = S.peages; M.d = S.pistes;
    const L = Pistes.liste(S), vu = new Set(), era = S.players[S.human < 0 ? 0 : S.human].era; for (const l of L) { if (l.route || !l.k) continue; const k = l.q.a * 16 + l.q.b, sig = l.k + '|' + (era > 4); vu.add(k); const v = M.s.get(k); if (v && v.P === l.P && v.sig === sig) continue; if (v) { if (v.P === l.P && performance.now() < v.t) continue; ote(M.s, k); } M.s.set(k, { m: met(Pistes.sentier(l, era)), P: l.P, sig, t: performance.now() + 3000 }); } for (const k of [...M.s.keys()]) if (!vu.has(k)) ote(M.s, k);
    const la = new Set(); for (const g of S.peages || []) { const k = g.o * 256 + g.a * 16 + g.b, moi = g.o === S.human; if (!moi && !this.reveal && !M.p.has(k) && !S.sees(g.x, g.z)) continue; la.add(k); const e = S.players[g.o].era, non = g.non.length || Object.values(g.dec).includes(1) ? 1 : 0, sig = [g.x, g.z, e, non].join(); const v = M.p.get(k); if (v && v.sig === sig) continue; if (v) ote(M.p, k);
      const q = S.piste(g.a, g.b); if (!q || !q.P) { la.delete(k); continue; } const s = surRoute(q.P, g.x, g.z).s, l = longueur(q.P), a = posConvoi({ P: q.P, l, re: 0 }, Math.max(0, s - 0.8)), b = posConvoi({ P: q.P, l, re: 0 }, Math.min(l, s + 0.8)), m = met(Pistes.poste(e, TEAM[g.o].hex, non)); m.castShadow = true; m.customDepthMaterial = this.dmat; const W = S.world, pris = (c) => W.occ[Math.floor(g.z - Math.sin(c) * 1.05) * S.n + Math.floor(g.x + Math.cos(c) * 1.05)]; let cap = Math.atan2(b[0] - a[0], b[1] - a[1]); if (pris(cap) && !pris(cap + Math.PI)) cap += Math.PI; const X = g.x + Math.cos(cap) * 1.05, Z = g.z - Math.sin(cap) * 1.05; m.position.set(g.x, Math.max(W.height(g.x, g.z), W.height(X, Z), 0), g.z); m.rotation.y = cap; M.p.set(k, { m, sig, c: [X, m.position.y + 0.5, Z] }); }
    for (const k of [...M.p.keys()]) if (!la.has(k)) ote(M.p, k);
  };
}
{
  const U = UI, avant = {}; for (const k of ['routes', 'route', 'mini', 'tap']) avant[k] = U[k];
  const nom = (S, i) => leaderOf(S.players[i]).court, prend = (G) => Object.entries(G).map(([k, n]) => n + ' ' + RES_NAME[k].toLowerCase()).join(', ');
  Object.assign(U, {
    mini() {
      avant.mini.call(this); const S = this.S, L = Pistes.liste(S); if (!L.length && !(S.peages || []).length) return; const cv = $('minic'), k = cv.width / (cv.clientWidth || 116), x = cv.getContext('2d'), Z = cv.height / k, C = this.mcentre(), s = (Z / S.n) * this.mz, y = G.R.view.yaw, a = Math.cos(y), d = Math.sin(y), X = (p, q) => Z / 2 + ((p - C.x) * a - (q - C.z) * d) * s, Y = (p, q) => Z / 2 + ((p - C.x) * d + (q - C.z) * a) * s;
      Pistes.trait(x, X, Y, L, 0.8); Pistes.signes(x, X, Y, S, 0.9);
    },
    pistesCarte(x, X, Y, k) { const S = this.S, A = (p) => X(p), B = (p, q) => Y(q); Pistes.trait(x, A, B, Pistes.liste(S), k); Pistes.signes(x, A, B, S, k); }, // carte des ressources (cartes.js)
    tap(x, y, dbl, right) { // toucher un poste de péage ouvre les routes
      const S = this.S; if (!this.mode && !this.mine().length) for (const g of S.peages || []) if (S.vis[Math.floor(g.z) * S.n + Math.floor(g.x)]) { const v = G.R.cvK?.pi?.p.get(g.o * 256 + g.a * 16 + g.b), q = v && G.R.screen(...v.c); if (q && q.f && Math.hypot(q.x - x, q.y - y) < 24) { const h = G.R.pick(x, y, right === undefined ? 32 : 18); if (h.e && h.e.u) break; if ([g.o, g.a, g.b].includes(S.human)) return this.routes(); return this.toast('Péage de ' + nom(S, g.o) + ' : ' + g.t + ' % des convois entre ' + nom(S, g.a) + ' et ' + nom(S, g.b)); } } return avant.tap.call(this, x, y, dbl, right);
    },
    routes(retour) {
      avant.routes.call(this, retour); const S = this.S, H = S.human; if (!S.pistesOk || S.o.essai) return; Pistes.liste(S, true); const b = $('modal').querySelector('.box'), x = b.querySelector('[data-x]'), e = document.createElement('div'); e.className = 'pgs'; const P = S.peages || [];
      const ouverte = (q) => routesDe(S, q.a).some((r) => routeSol(r) && (r.a === q.b || r.b === q.b)), couple = (q) => nom(S, q.a) + ' et ' + nom(S, q.b), ecus = (q) => [q.a, q.b].map((i) => '<img alt="" src="' + ecu(S.players[i].f, TEAM[i].hex, S.players[i].era) + '">').join('');
      const subis = P.filter((g) => g.a === H || g.b === H).map((g, i) => { const non = g.non.includes(H), v = S.peageLibre(g.o, g.a, g.b), a = g.a === H ? g.b : g.a; return '<div class="pge"><div class="ecs"><img alt="" src="' + ecu(S.players[g.o].f, TEAM[g.o].hex, S.players[g.o].era) + '"></div><div><h3>' + nom(S, g.o) + ' prélève ' + g.t + ' %</h3><p>Sur ta route avec ' + nom(S, a) + '. ' + (!v ? 'Suspendu : vous êtes alliés ou en guerre.' : non ? '<b class="war">Tu passes sans payer</b> et la tension monte.' : 'Déjà versé : ' + (prend(g.g) || 'rien') + '.') + '</p></div><div class="op"><button data-s="' + P.indexOf(g) + ':1" class="' + (non ? '' : 'on') + '">Payer</button><button data-s="' + P.indexOf(g) + ':0" class="' + (non ? 'on' : '') + '">Refuser</button></div></div>'; }).join('');
      const V = S.passages(H), miens = V.map((q, i) => { const g = P.find((v) => v.o === H && v.a === q.a && v.b === q.b), t = g ? g.t : 0, lib = S.peageLibre(H, q.a, q.b), refus = g && [q.a, q.b].filter((j) => (S.players[j].ai ? g.dec[j] : g.non.includes(j))); return '<div class="pge"><div class="ecs">' + ecus(q) + '</div><div><h3>Entre ' + couple(q) + '</h3><p>' + (q.d < 1.5 ? 'Passe devant chez toi' : 'Passe à ' + Math.round(q.d) + ' cases de chez toi') + (ouverte(q) ? ', route ouverte' : ', aucun convoi pour l’instant') + '.' + (!lib ? ' Un allié ou un ennemi ne paie pas.' : refus && refus.length ? ' <b class="war">' + refus.map((j) => nom(S, j)).join(' et ') + ' refuse de payer.</b>' : g && g.n ? ' Reçu : ' + prend(g.g) + '.' : '') + ' <button class="lien" data-l="' + i + '">Voir l’endroit</button></p></div><div class="op">' + PEAGE.taux.map((v) => '<button data-t="' + i + ':' + v + '" class="' + (v === t ? 'on' : '') + '" aria-pressed="' + (v === t) + '">' + (v ? v + ' %' : 'Aucun') + '</button>').join('') + '</div></div>'; }).join('');
      e.innerHTML = '<h3 class="cl">Péages</h3>' + (subis || '') + (miens ? '<p class="sm">Ces chemins longent tes terres. Un péage prend une part de chaque convoi, mais il agace ceux qui le paient, et certains refusent.</p>' + miens : subis ? '' : '<p class="sm">Aucun chemin entre deux autres pays ne passe à moins de ' + PEAGE.portee + ' cases de tes bâtiments. Construis près d’un chemin pour y poser un péage.</p>'); x.before(e);
      e.onclick = (ev) => { const t = ev.target.closest('button'); if (!t) return; ev.stopPropagation(); Snd.play('tap'); const haut = b.scrollTop, refait = () => { const f = this.escape; if (f) clearInterval(this.rtI); this.routes(retour); const n = $('modal').querySelector('.box'); if (n) n.scrollTop = haut; };
        if (t.dataset.l) { const q = V[+t.dataset.l]; clearInterval(this.rtI); this.close(); G.look(q.x, q.z); return; }
        if (t.dataset.s) { const [i, o] = t.dataset.s.split(':').map(Number), g = P[i]; if (g) G.fait('payerPeage', g.o, g.a, g.b, !!o); } else { const [i, v] = t.dataset.t.split(':').map(Number), q = V[i]; G.fait('reglerPeage', q.a, q.b, v); } G.net ? setTimeout(refait, 450) : refait(); };
    },
    route(e) {
      if (e.f !== 'peage') return avant.route.call(this, e); const S = this.S, H = S.human, g = e.g, paie = g.a === H || g.b === H, autre = paie && nom(S, g.a === H ? g.b : g.a), lieu = { x: g.x, z: g.z }, ouvre = () => this.routes(), vit = paie && routesDe(S, H).some((r) => routeSol(r) && (r.a === (g.a === H ? g.b : g.a) || r.b === (g.a === H ? g.b : g.a)));
      if (e.q === 'pose') { if (g.o === H) { Snd.play('done'); this.toast('Péage de ' + g.t + ' % entre ' + nom(S, g.a) + ' et ' + nom(S, g.b), 'good', lieu); } else if (paie) { Snd.play('parchemin'); this.toast(nom(S, g.o) + ' demande un péage de ' + g.t + ' % sur ' + (vit ? 'ta route' : 'le chemin') + ' avec ' + autre + '. Touche ici pour décider', 'bad', lieu, ouvre); } return; }
      if (e.q === 'leve') { if (paie) this.toast(nom(S, g.o) + ' lève son péage sur ton chemin avec ' + autre, 'good', lieu); return; }
      if (e.q === 'perdu') { if (g.o === H) this.toast('Péage fermé : le chemin ne passe plus près de tes bâtiments', 'bad', lieu); return; }
      if (e.q === 'refuse') { if (g.o === H) { Snd.play('alarm'); this.toast(nom(S, e.par) + ' refuse de payer ton péage', 'bad', lieu, ouvre); } return; }
      if (e.q === 'paye') { if (g.o === H && g.n === 1) { Snd.play('depot_or'); this.toast('Premier péage encaissé : ' + e.w + ' ' + RES_NAME[e.res].toLowerCase(), 'good', lieu); } return; }
      if (e.q === 'force' && g.r === 1) { if (g.o === H) { Snd.play('alarm'); this.toast('Un convoi de ' + nom(S, e.par) + ' est passé sans payer. Baisse le péage, ou coupe-lui la route', 'bad', lieu, ouvre); } else if (e.par === H) this.toast('Ton convoi est passé sans payer. ' + nom(S, g.o) + ' est furieux', 'bad', lieu); }
    },
  });
}
