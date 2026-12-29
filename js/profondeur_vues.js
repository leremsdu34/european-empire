/* European Empire — mines profondes, usine de carburant, marché et tracteurs, côté écran. Aucune règle ici. À charger après mineurs_vues, avant main. */
'use strict';
/* ---------- mines profondes : aspect 5 ; le minerai donne la couleur du terril ---------- */
const FOND_C = { minefer: MINERAI.fer, mineor: MINERAI.or, mineuranium: MINERAI.uranium, houillere: [0x1d1c1e, 0x2c2a2b, 0x3a383a] };
const mineFond = (g, t, e, T) => {
  const C = FOND_C[t], c = e < 7 ? ACIER_G : 0xd8dcda, o = { m: 'steel', seg: 6 }; pad(g, 2, e, t === 'minefer' ? 0x8f5a42 : 0x6f6a66);
  if (e < 7) { // grand chevalement d'acier à deux molettes, salle des machines en brique
    for (const a of [-1, 1]) { g.limb(-0.42 + a * 0.3, 0, -0.66, -0.42 + a * 0.15, 2.7, -0.4, 0.05, 0.036, c, o); g.limb(-0.42 + a * 0.3, 0, -0.1, -0.42 + a * 0.15, 2.7, -0.36, 0.05, 0.036, c, o); g.limb(-0.42 + a * 0.32, 0, 0.72, -0.42 + a * 0.15, 2.6, -0.32, 0.05, 0.036, c, o); }
    for (const y of [0.7, 1.3, 1.9, 2.35]) { const r = 0.3 - y * 0.055; for (const z of [-0.62 + y * 0.09, -0.12 - y * 0.09]) g.box(r * 2 + 0.05, 0.045, 0.045, -0.42, y, z, c, o); } g.box(0.42, 0.05, 0.46, -0.42, 2.62, -0.38, c, o);
    g.box(0.66, 0.5, 0.66, -0.42, 0, -0.4, 0xa86048, { m: 'brick' }); g.box(0.7, 0.05, 0.7, -0.42, 0.5, -0.4, 0x5f676c, { m: 'steel' });
    at(g, 0.48, 0, -0.5, 0, () => { g.box(0.78, 0.66, 0.7, 0, 0, 0, 0xb0654c, { m: 'brick' }); g.roof(0.82, 0.24, 0.78, 0, 0.64, 0, 0x5f676c, { m: 'tile', t: 0.05 }); for (const x of [-0.24, 0, 0.24]) g.box(0.13, 0.34, 0.04, x, 0.2, 0.35, 0x4a5a68, { m: 'glass' }); }); g.limb(-0.42, 2.72, -0.3, 0.4, 0.7, -0.36, 0.01, 0.01, 0x26282a, { seg: 4 });
  } else { // tour d'extraction en béton
    g.box(0.62, 2.5, 0.62, -0.42, 0, -0.42, 0xcfd0ca, { m: 'concrete' }); g.box(0.86, 0.56, 0.74, -0.42, 2.3, -0.42, 0xdfe2de, { m: 'steel' }); g.box(0.88, 0.09, 0.76, -0.42, 2.42, -0.42, T, { m: 'steel' }); g.box(0.88, 0.05, 0.78, -0.42, 2.86, -0.42, 0x5d676c, { m: 'steel' }); g.box(0.6, 0.18, 0.76, -0.42, 2.58, -0.41, 0x4a6472, { m: 'glass' }); for (let i = 0; i < 4; i++) g.box(0.1, 0.26, 0.02, -0.42, 0.45 + i * 0.44, -0.1, 0x4a6472, { m: 'glass' });
    g.box(0.8, 0.46, 0.6, 0.48, 0, -0.56, 0xcfd2d0, { m: 'steel' }); g.box(0.86, 0.05, 0.66, 0.48, 0.46, -0.56, 0x5d676c, { m: 'steel' });
  }
  bandeM(g, -0.12, 0.5, -0.2, 0.4, 0.62, 0.36, C); g.cone(0.46, 0.5, 0.46, 0, 0.5, C[1], { seg: 13, m: 'dirt', flat: false }); for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 0.12 + (i % 5) * 0.075; g.rock(0.045 + (i % 3) * 0.016, 0.46 + Math.cos(a) * r, 0.48 - r * 1.02, 0.5 + Math.sin(a) * r, C[i % 3], { k: i % 3, m: 'rock' }); }
  if (e < 7) { railsM(g, -0.42, 0.0, 0.9); wagonnet(g, -0.42, 0.34, 0, C[0]); wagonnet(g, -0.42, 0.7, 0, C[0]); } else camionM(g, -0.42, 0.42, 0.25, C);
  if (t === 'mineuranium') for (const x of [0.2, 0.38, 0.56]) futR(g, x + 0.2, -0.14, 0); if (t === 'mineor') for (let i = 0; i < 3; i++) g.box(0.17, 0.07, 0.09, -0.1 + (i % 2) * 0.1, 0.03 + (i > 1 ? 0.07 : 0), 0.84 - i * 0.04, 0xffcf3a, { m: 'metal', taper: 0.8 }); g.flag(-0.88, 0, 0.88, 1.5, T, { w: 0.42 });
};
/* usine de carburant : le charbon entre par la bande, le pétrole de synthèse sort des colonnes */
const usineCarburant = (g, fond, T) => {
  const C = FOND_C.houillere, N = 0xc9cfd1; pad(g, 2, 7, 0x6f6a66); for (const [x, z, r, h] of [[-0.62, -0.62, 0.16, 2.3], [-0.2, -0.66, 0.12, 1.8], [0.12, -0.66, 0.1, 1.45]]) { g.cyl(r, r, h, x, 0.03, z, N, { seg: 16, m: 'steel' }); g.ball(r, r * 0.7, r, x, h + 0.03, z, N, { det: 2, m: 'steel' }); for (let y = 0.45; y < h; y += 0.45) g.cyl(r + 0.045, r + 0.045, 0.03, x, y, z, 0x7f898d, { seg: 16, m: 'steel' }); }
  g.limb(-0.62, 2.1, -0.46, -0.2, 1.6, -0.54, 0.025, 0.025, 0xb5402c, { seg: 6, m: 'steel' }); g.limb(-0.2, 1.5, -0.54, 0.12, 1.2, -0.56, 0.025, 0.025, 0xb5402c, { seg: 6, m: 'steel' }); g.cyl(0.035, 0.045, 2.5, 0.86, 0.02, -0.84, 0x8a9094, { seg: 8, m: 'steel' }); g.cone(0.06, 0.2, 0.86, 2.52, -0.84, 0xff9a3a, { seg: 7 }); // torchère
  cuveP(g, 0.56, -0.3, 0.3, 0.5, 0xe4e6e2); cuveP(g, 0.66, 0.26, 0.2, 0.4, 0xe4e6e2); g.cyl(0.305, 0.305, 0.08, 0.56, 0.3, -0.3, T, { seg: 20, m: 'steel' }); g.limb(-0.05, 0.1, -0.5, 0.36, 0.12, -0.3, 0.025, 0.025, 0x5d5f60, { seg: 6, m: 'steel' });
  g.cone(0.34, 0.34, -0.5, 0, 0.52, C[1], { seg: 11, m: 'dirt', flat: false }); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.1 + (i % 4) * 0.07; g.rock(0.045 + (i % 3) * 0.014, -0.5 + Math.cos(a) * r, 0.32 - r * 0.95, 0.52 + Math.sin(a) * r, C[i % 3], { k: i % 3, m: 'rock' }); } bandeM(g, -0.5, 0.36, 0.3, -0.6, 0.95, -0.4, C);
  for (const x of [0.2, 0.36]) drum(g, x, 0.72, 0x2f4a5e); if (fond) { at(g, 0.0, 0, 0.1, 0, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) g.limb(a * 0.16, 0, b * 0.16, a * 0.07, 1.5, b * 0.07, 0.028, 0.022, 0xd8dcda, { seg: 5, m: 'steel' }); g.box(0.22, 0.04, 0.22, 0, 1.48, 0, 0xd8dcda, { m: 'steel' }); molette2(g, 0.14, 1.64); }); } g.flag(-0.88, 0, 0.88, 1.5, T, { w: 0.42 });
};
const molette2 = (g, r, y) => g.add(prim('tore', () => new T3.TorusGeometry(1, 0.13, 6, 18)), 0, y, 0, 0x2f3437, { ry: Math.PI / 2, s: [r, r, r], m: 'metal' });
for (const t in MINES_FOND) { const f = MODELS[t]; MODELS[t] = function (g, S, e, T, v, mask, ...q) { if (mask === 5) return mineFond(g, t, e, T); if (mask === 6 || mask === 7) return usineCarburant(g, mask === 7, T); return f(g, S, e, T, v, mask, ...q); }; }
MOBILES.fond = Object.fromEntries([5, 6].map((e) => [e, [-1, 1].map((a) => [(g) => molette(g, 0.25), [-0.42 + a * 0.09, 2.8, -0.38], 'x', a * 1.7])])); // les deux câbles tournent en sens contraire
{ const f = aspectEnergie; aspectEnergie = function (b, p) { const S = UI.S; if (b.p >= 1 && S && S.prof && MINES_FOND[b.t]) { const d = S.profonde(b); if (S.carburant(b)) return d ? 7 : 6; if (d) return 5; } return f(b, p); }; }

/* ---------- tracteur des fermes : il laboure en boucle tant qu'un villageois y travaille ---------- */
const tracteurF = (g, e) => { // l'avant regarde +z, les roues touchent y = 0
  const c = e > 6 ? 0x2f7a3a : 0xc0432e; g.box(0.2, 0.17, 0.42, 0, 0.2, 0.14, c, { m: 'metal' }); g.box(0.34, 0.1, 0.3, 0, 0.2, -0.2, c, { m: 'metal' }); g.box(0.16, 0.1, 0.02, 0, 0.23, 0.36, 0x2a2c2e, { m: 'metal' }); for (const a of [-1, 1]) g.ball(0.025, 0.025, 0.015, a * 0.06, 0.34, 0.36, 0xfff2c0, { det: 1 });
  if (e > 6) { g.box(0.32, 0.28, 0.3, 0, 0.3, -0.18, 0x35505e, { m: 'glass' }); g.box(0.36, 0.03, 0.34, 0, 0.58, -0.18, c, { m: 'metal' }); } else { g.box(0.16, 0.14, 0.04, 0, 0.32, -0.3, 0x2a2420, { m: 'hide' }); g.cyl(0.015, 0.015, 0.24, 0.05, 0.36, 0.22, 0x2a2a2c, { seg: 6 }); g.box(0.15, 0.2, 0.12, 0, 0.36, -0.2, 0x4a6a8c, { m: 'cloth' }); g.ball(0.06, 0.07, 0.06, 0, 0.62, -0.2, 0xd9a883, { det: 2 }); g.cyl(0.1, 0.1, 0.015, 0, 0.66, -0.2, 0xd8b56a, { seg: 10 }); }
  g.box(0.7, 0.05, 0.08, 0, 0.12, -0.52, 0x5a5f62, { m: 'steel' }); g.limb(0, 0.16, -0.35, 0, 0.14, -0.52, 0.02, 0.02, 0x5a5f62, { seg: 5, m: 'steel' }); for (let i = 0; i < 6; i++) g.box(0.02, 0.13, 0.05, -0.3 + i * 0.12, 0, -0.54, 0x5a5f62, { m: 'steel', rx: 0.4 });
};
const roueT = (g, r, w) => { g.cyl(r, r, w, 0, -w / 2, 0, 0x1c1c1e, { rz: Math.PI / 2, seg: 16 }); g.cyl(r * 0.5, r * 0.5, w * 1.1, 0, -w * 0.55, 0, 0xd8b23c, { rz: Math.PI / 2, seg: 12, m: 'metal' }); for (let i = 0; i < 8; i++) { const a = i * 0.7854; g.box(w * 1.04, 0.03, 0.03, 0, Math.sin(a) * r - 0.015, Math.cos(a) * r, 0x2c2c2e, { rx: -a }); } };
const _tf = {}; const pieceT = (k, f) => _tf[k] || (_tf[k] = (() => { const g = new GB(); f(g); return g.build(); })());
const CIRCUIT = {}; function circuitT(e) { // sillons parcourus un sur deux à l'aller, les autres au retour ; demi-tours arrondis. Renvoie [points x z, longueur cumulée]
  if (CIRCUIT[e]) return CIRCUIT[e]; const long = e > 6, V = long ? [-0.05, 0.31, 0.67, 1.03] : [-1.05, -0.63, -0.21, 0.21, 0.63, 1.05], N = V.length, ordre = []; for (let i = 0; i < N; i += 2) ordre.push(i); for (let i = N - 1; i > 0; i -= 2) ordre.push(i);
  const P = [], B = 0.86; ordre.forEach((q, k) => { const a = V[q], b = V[ordre[(k + 1) % N]], s = k % 2 ? -1 : 1; for (let i = 0; i <= 8; i++) P.push([a, s * B * (i / 4 - 1)]); const r = (b - a) / 2, h = Math.min(0.42, Math.abs(r)); for (let i = 1; i < 10; i++) { const t = (i / 10) * Math.PI; P.push([a + r * (1 - Math.cos(t)), s * (B + Math.sin(t) * h)]); } });
  const Q = P.map(([u, w]) => (long ? [u, w] : [w, u])), D = [0]; Q.forEach((p, i) => { const n = Q[(i + 1) % Q.length]; D.push(D[i] + Math.hypot(n[0] - p[0], n[1] - p[1])); }); return (CIRCUIT[e] = [Q, D]);
}
function surCircuit([Q, D], s) { const T = D[D.length - 1]; s = ((s % T) + T) % T; let a = 0, b = D.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (D[m] <= s) a = m; else b = m; } const p = Q[a], n = Q[(a + 1) % Q.length], k = (s - D[a]) / (D[a + 1] - D[a] || 1); return [p[0] + (n[0] - p[0]) * k, p[1] + (n[1] - p[1]) * k]; }
{
  const R = Renderer.prototype, sync = R.syncBuildings, V = 0.42; // cases par seconde
  R.syncBuildings = function () {
    for (const b of this.S.blds.values()) { const m = this.bm.get(b.id); if (m) { if (m.userData.ty && m.userData.ty !== b.t) m.userData.key = ''; m.userData.ty = b.t; } } // une houillère devenue derrick se redessine
    sync.call(this); const S = this.S; if (S.world.sites && S.mue(S.human)) S.world.sites.forEach((s, i) => { const m = this.siteM[i]; if (s.cle === 'charbon' && !m.userData.mue) { m.userData.mue = 1; m.geometry = siteGeo('petrole', s.gros); } }); // le charbon devient une nappe de pétrole
    const n = performance.now() / 1000, dt = Math.min(0.1, n - (this.trT || n)); this.trT = n; const va = typeof G === 'undefined' || G.state !== 'pause';
    for (const b of S.blds.values()) {
      if (b.t !== 'champ') continue; const m = this.bm.get(b.id); if (!m) continue; const e = S.players[b.o].era, k = e >= 6 && b.p >= 1 ? e : 0; let q = m.userData.tr;
      if ((q ? q.e : 0) !== k) { if (q) m.remove(q.g); q = m.userData.tr = null; if (k) { const g = new T3.Group(); g.scale.setScalar(1.2); const pose = (geo, x, y, z) => { const r = new T3.Mesh(geo, this.mat); r.castShadow = true; r.receiveShadow = true; r.customDepthMaterial = this.dmat; r.position.set(x, y, z); g.add(r); return r; }; pose(pieceT('c' + k, (x) => tracteurF(x, k)), 0, 0, 0); const w = [[0.2, 0.1, 0.22, -0.2], [0.2, 0.1, -0.22, -0.2], [0.11, 0.06, 0.15, 0.26], [0.11, 0.06, -0.15, 0.26]].map(([r, l, x, z]) => [pose(pieceT('r' + r, (g2) => roueT(g2, r, l)), x, r, z), r]); m.add(g); q = m.userData.tr = { e: k, g, w, s: (b.id * 1.7) % 9, v: 0 }; } }
      if (!q) continue; const u = S.units.get(b.w), trav = va && !!u && u.o === b.o && u.ord.k === 'farm' && u.ord.id === b.id && Math.abs(u.x - b.x) < 3 && Math.abs(u.z - b.z) < 3; q.v += ((trav ? V : 0) - q.v) * Math.min(1, dt * 2); if (!va) continue; if (!m.visible && q.vu) continue; q.vu = 1; q.s += q.v * dt; // il ralentit et s'arrête quand le champ est vide
      const C = circuitT(k), p = surCircuit(C, q.s), a = surCircuit(C, q.s + 0.12), z = surCircuit(C, q.s - 0.12); q.g.position.set(p[0], 0.05 + (q.v > 0.1 ? Math.sin(n * 19 + b.id) * 0.004 : 0), p[1]); q.g.rotation.y = Math.atan2(a[0] - z[0], a[1] - z[1]); for (const [r, y] of q.w) r.rotation.x += (q.v * dt) / y;
      if (q.v > 0.2 && Math.random() < 0.1 && m.visible && (this.reveal || S.sees(b.x, b.z))) this.parts.add('dust', b.x + p[0] - Math.sin(q.g.rotation.y) * 0.5, m.position.y + 0.1, b.z + p[1] - Math.cos(q.g.rotation.y) * 0.5, 0.6);
    }
  };
}
/* ---------- marché : combien par transaction, et combien de transactions ---------- */
const MONTANTS = [100, 200, 500, 1000, 2000], FOIS_M = [1, 2, 5, 10], ESP = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
{
  const U = UI, avant = {}; for (const k of ['actions']) avant[k] = U[k];
  Object.assign(U, {
    mMt: 100, mFois: 1,
    lots() { return Math.min(LOTS_MAX, (this.mMt / 100) * this.mFois); },
    commerce(r, achat) { // passe l'ordre et dit ce qui a vraiment été échangé
      const S = this.S, p = this.me, n = this.lots(), [k, or] = S.devis(p, r, achat, n), nom = RES_NAME[r].toLowerCase(); if (!k) { this.toast(achat ? 'Il manque de l’or' : 'Il faut 100 ' + nom + ' au moins', 'bad'); Snd.play('no'); return; }
      const e = G.fait('echanger', r, achat, k); if (e !== undefined && e !== 'ok') { Snd.play('no'); return; } Snd.play('order'); this.toast((achat ? 'Acheté : ' : 'Vendu : ') + ESP(k * 100) + ' ' + nom + ' pour ' + ESP(or) + ' or' + (k < n ? ', tout ce que ' + (achat ? 'ton or permet' : 'tu avais') : ''), 'good'); this.sig = ''; this.panel(); this.top();
    },
    actions(E) {
      const a = avant.actions.call(this, E), S = this.S, p = this.me, e = E[0]; if (!S.prof || !e) return a;
      if (e.u) { if (this.tab || p.era < 7 || S.mue(p.i) || !E.every((u) => u.o === S.human && u.t === 'colon') || a.some((q) => q.id === 'bhouillere')) return a; const i = a.findIndex((q) => q.id === 'bderrick'); const f = this.fiche('houillere'); f.label = f.name = bname('houillere', 7, p.f); f.desc = 'Sur un gisement de charbon. Transforme le charbon en pétrole de synthèse : 30 pétrole par minute.'; a.splice(i < 0 ? a.length : i, 0, f); return a; }
      if (e.t !== 'marche' || e.p < 1 || e.o !== S.human) return a; const n = this.lots(), q = ESP(n * 100), suiv = (L, v) => L[(L.indexOf(v) + 1) % L.length];
      const b = a.filter((x) => !/^[va](food|wood|stone|fer|charbon|petrole)$/.test(x.id)), L = [{ id: 'mm' + this.mMt, svg: 'gold', label: 'Lot ' + ESP(this.mMt), name: 'Montant d’une transaction', desc: 'Touche pour changer : ' + MONTANTS.map(ESP).join(', ') + '.', on: this.mMt > 100, fn: () => { this.mMt = suiv(MONTANTS, this.mMt); this.sig = ''; this.panel(); } }, { id: 'mf' + this.mFois, svg: 'camion', label: '× ' + this.mFois, name: 'Nombre de transactions', desc: 'Touche pour changer : ' + FOIS_M.join(', ') + ' d’un coup.', on: this.mFois > 1, fn: () => { this.mFois = suiv(FOIS_M, this.mFois); this.sig = ''; this.panel(); } }];
      for (const r of ['food', 'wood', 'stone', ...clesDe(S, p)]) { const nom = RES_NAME[r].toLowerCase(), v = S.devis(p, r, false, n), riche = { ...p, gold: 1e12 }, c = S.devis(riche, r, true, n)[1]; L.push({ id: 'v' + r + n, svg: r, label: 'Vendre ' + q, off: p[r] < 100 && 'Il faut 100 ' + nom, name: 'Vendre ' + q + ' ' + nom, desc: v[0] < n ? 'Tu peux en vendre ' + ESP(v[0] * 100) + ', pour ' + ESP(v[1]) + ' or.' : 'Rapporte ' + ESP(v[1]) + ' or. Le prix baisse un peu à chaque lot de 100, puis remonte avec le temps.', fn: () => this.commerce(r, false) }, { id: 'a' + r + n, svg: r, label: 'Acheter ' + q, cost: { gold: c }, name: 'Acheter ' + q + ' ' + nom, desc: 'Le prix monte un peu à chaque lot de 100, puis redescend avec le temps. S’il manque de l’or, tu achètes ce qu’il permet.', fn: () => this.commerce(r, true) }); }
      return L.concat(b);
    },
  });
}
