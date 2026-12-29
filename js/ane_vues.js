/* European Empire — loin de l'eau, le moulin à eau laisse la place au moulin à âne : noms, dessins, âne qui tourne, textes.
   Affichage seulement : coût, vivres et règles sont ceux de la lignée « roue » bâtie loin de l'eau. À charger après rives_vues et fermes_vues, avant main. */
'use strict';
const ANE = { // étape par époque : nom, explication
  2: ['Moulin à âne', 'Un âne fait tourner la meule de pierre, comme dans les boulangeries de Pompéi.'],
  3: ['Grand moulin à âne', 'L’âne entraîne une lourde meule debout, qui roule sur le grain.'],
  4: ['Manège à deux ânes', 'Deux ânes tournent sous une grande roue dentée qui entraîne les meules du bâtiment.'],
  5: ['Moulin à vapeur', 'La machine à vapeur remplace les ânes : plus besoin de rivière.'],
  6: ['Centrale à charbon', 'La vapeur fait tourner une turbine et un générateur.'],
  7: ['Centrale nucléaire', 'La plus puissante des centrales.'],
};
BNAME.ane = [2, 2, 2, 3, 4, 5, 6, 7].map((e) => ANE[e][0]); for (const f in NOMS_ROUE) BNPEUPLE[f].ane = { 7: f === 'autriche' ? 'Centrale à gaz' : NOMS_ROUE[f] }; // sans rivière, pas de barrage
const _rive = new WeakMap();
const loinEau = (S, b) => { if (!b || b.t !== 'roue' || !S || !S.surRive || !S.prof) return false; let r = _rive.get(b); if (r === undefined) _rive.set(b, (r = !b.bon && !S.presEau(b.i, b.j, BUILDINGS.roue.size))); return r; };
const genreBat = (b, S = G.S) => (loinEau(S, b) ? 'ane' : b.t); // pour bname : le nom qui convient à ce bâtiment-là

/* ---------- dessins ---------- */
const ECH_ANE = 0.66, _pa = {}, pieceA = (k, f) => { if (_pa[k]) return _pa[k]; const g = new GB(); f(g); return (_pa[k] = g.build()); };
const GRIS_A = 0x8b8177, CLAIR_A = 0xd9cfbf, FONCE_A = 0x4a423c;
const corpsAne = (g, T) => { // regarde +z, hauteur d'un cheval avant réduction
  g.tube(CORPSC.map((q) => [q[0], q[1] - 0.02, q[2] * 0.95, q[3] * 0.95, q[4], 0, 0]), GRIS_A, { seg: 14 }); g.ball(0.105, 0.06, 0.26, 0, 0.555, -0.05, CLAIR_A, { det: 2, m: 'hair' });
  g.tube([[0, 0.7, 0.2, 0.07, 0.13], [0, 0.78, 0.29, 0.075, 0.125], [0, 0.87, 0.375, 0.062, 0.1], [0, 0.95, 0.44, 0.052, 0.08], [0, 0.99, 0.48, 0.03, 0.045]], GRIS_A, { seg: 10 });
  g.tube([[0, 1.0, 0.44, 0.015, 0.02], [0, 0.99, 0.47, 0.05, 0.056], [0, 0.95, 0.525, 0.056, 0.07], [0, 0.895, 0.585, 0.05, 0.06], [0, 0.835, 0.64, 0.043, 0.048, 0, 0, CLAIR_A], [0, 0.795, 0.675, 0.04, 0.042, 0, 0, CLAIR_A], [0, 0.78, 0.69, 0.01, 0.012, 0, 0, CLAIR_A]], GRIS_A, { seg: 10 });
  for (const a of [-1, 1]) { g.limb(a * 0.035, 0.99, 0.455, a * 0.075, 1.12, 0.43, 0.026, 0.036, GRIS_A, { seg: 7, m: 'hair' }); g.limb(a * 0.075, 1.12, 0.43, a * 0.1, 1.27, 0.42, 0.036, 0.008, FONCE_A, { seg: 7, m: 'hair' }); g.ball(0.011, 0.014, 0.014, a * 0.055, 0.95, 0.54, 0x0c0806, { det: 1 }); g.ball(0.007, 0.009, 0.007, a * 0.022, 0.81, 0.685, 0x120c0a, { det: 0 }); } // longues oreilles
  for (let i = 0; i < 6; i++) g.box(0.026, 0.075, 0.07, 0, 0.78 + i * 0.042, 0.16 + i * 0.05, FONCE_A, { rx: -0.8, m: 'hair' }); g.limb(0, 0.79, -0.4, 0, 0.42, -0.47, 0.018, 0.012, GRIS_A, { seg: 5, m: 'hair' }); g.ball(0.028, 0.08, 0.028, 0, 0.37, -0.475, FONCE_A, { det: 1, m: 'hair' });
  g.tube([[0, 0.7, -0.13, 0.155, 0.176], [0, 0.69, 0.07, 0.152, 0.186]], T, { seg: 14, m: 'cloth' }); g.tube([[0, 0.72, 0.185, 0.128, 0.17], [0, 0.735, 0.235, 0.126, 0.172]], 0x6e4a2c, { seg: 12, m: 'hide' }); // tapis aux couleurs du pays, collier
  for (const s of [-1, 1]) g.limb(s * 0.15, 0.68, 0.2, s * 0.15, 0.62, -0.52, 0.012, 0.012, 0x4a3222, { seg: 4, m: 'hide' }); g.limb(-0.2, 0.62, -0.52, 0.2, 0.62, -0.52, 0.022, 0.022, PALE_BOIS, { seg: 5, m: 'plank' });
};
const patteAne = (g, av) => { const P = av ? [[0.06, 0, 0.05], [-0.1, 0.005, 0.045], [-0.28, 0, 0.03], [-0.48, -0.004, 0.024], [-0.56, 0.005, 0.03], [-0.6, 0.012, 0.024]] : [[0.06, 0, 0.07], [-0.1, 0, 0.062], [-0.25, -0.045, 0.038], [-0.32, -0.065, 0.032], [-0.48, -0.05, 0.024], [-0.56, -0.03, 0.03], [-0.6, -0.022, 0.024]]; for (let i = 0; i < P.length - 1; i++) { const [a, z, r] = P[i], [b, y, q] = P[i + 1]; g.limb(0, a, z, 0, b, y, r, q, i > 2 ? CLAIR_A : GRIS_A, { seg: 7, m: 'hair' }); } const [, z] = P[P.length - 1]; g.cyl(0.03, 0.04, 0.06, 0, -0.655, z + 0.012, 0x241c17, { seg: 7 }); };
const PATTES = [[-0.07, 0.24, 1, 0], [0.07, 0.24, 1, Math.PI], [-0.075, -0.29, 0, Math.PI], [0.075, -0.29, 0, 0]], HANCHE = 0.655;
const aneFixe = (g, T, x, z, ry) => { const S = new T3.Matrix4().makeRotationY(ry).scale(new T3.Vector3(ECH_ANE, ECH_ANE, ECH_ANE)).setPosition(x, 0.03, z), k = g.xf; g.xf = k ? k.clone().multiply(S) : S; corpsAne(g, T); const m = g.xf; for (const [px, pz, av, ph] of PATTES) { g.xf = m.clone().multiply(new T3.Matrix4().makeRotationX(ph ? 0.28 : -0.28).setPosition(px, HANCHE, pz)); patteAne(g, av); } g.xf = k; };
/* le manège : ce qui tourne avec l'âne, autour de son centre ; R = longueur du bras */
const MANEGE = { 2: { x: 0.34, z: 0.36, R: 0.8, n: 1, v: 0.62 }, 3: { x: 0.36, z: 0.4, R: 0.86, n: 1, v: 0.6 }, 4: { x: 0.36, z: 0.42, R: 0.88, n: 2, v: 0.6 } };
const tournant = (g, e) => {
  const { R, n } = MANEGE[e]; for (let i = 0; i < n; i++) at(g, 0, 0, 0, i * Math.PI, () => { const y = 0.66 * ECH_ANE + 0.03; if (e === 3) { g.limb(0, 0.62, 0, R, 0.52, 0.2, 0.034, 0.024, PALE_BOIS, { seg: 6, m: 'plank' }); g.limb(R, 0.52, 0.2, R, y, 0.34, 0.016, 0.016, 0x4a3222, { seg: 4 }); } else { g.limb(0, e === 4 ? 0.8 : 0.6, 0, R, 0.54, 0.24, 0.034, 0.024, PALE_BOIS, { seg: 6, m: 'plank' }); g.limb(R, 0.54, 0.24, R, y, 0.36, 0.016, 0.016, 0x4a3222, { seg: 4 }); } });
  if (e === 2) { g.turn('sablier', [[0.001, 0.36], [0.17, 0.36], [0.27, 0.27], [0.255, 0.27], [0.12, 0.45], [0.12, 0.49], [0.27, 0.72], [0.23, 0.72], [0.1, 0.55], [0.001, 0.55]], 0, 0, 0, 0x77706a, { seg: 20, m: 'stone' }); g.box(0.62, 0.05, 0.06, 0, 0.49, 0, PALE_BOIS, { m: 'plank' }); g.cyl(0.19, 0.1, 0.05, 0, 0.62, 0, 0xd8b566, { seg: 14 }); } // meule en sablier, pleine de grain
  else if (e === 3) { g.cyl(0.05, 0.06, 0.95, 0, 0.1, 0, 0x6e4c30, { seg: 8, m: 'plank' }); g.limb(0, 0.38, 0, -0.5, 0.38, 0, 0.028, 0.028, PALE_BOIS, { seg: 6, m: 'plank' }); }
  else { g.cyl(0.07, 0.08, 1.5, 0, 0.05, 0, 0x6e4c30, { seg: 10, m: 'plank' }); g.cyl(0.52, 0.52, 0.06, 0, 1.18, 0, 0x8a6540, { seg: 28, m: 'plank' }); g.cyl(0.36, 0.36, 0.07, 0, 1.18, 0, 0x6e4c30, { seg: 28, m: 'plank' }); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; g.box(0.045, 0.075, 0.075, Math.sin(a) * 0.54, 1.17, Math.cos(a) * 0.54, 0xb98d58, { ry: a, m: 'plank' }); } } // grande roue dentée
};
const meuleDebout = (g) => { g.cyl(0.3, 0.3, 0.13, 0, -0.065, 0, 0xa39c90, { rz: Math.PI / 2, seg: 24, m: 'stone' }); g.cyl(0.06, 0.06, 0.2, 0, -0.1, 0, 0x4d3524, { rz: Math.PI / 2, seg: 8, m: 'plank' }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = i * 1.571; g.box(0.012, 0.13, 0.03, s * 0.066, Math.cos(a) * 0.18 - 0.065, Math.sin(a) * 0.18, 0x7d766b, { rx: a, m: 'stone' }); } };
const volant = (g) => { for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, b = ((i + 1) / 20) * 6.283; g.limb(0, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0, Math.cos(b) * 0.42, Math.sin(b) * 0.42, 0.036, 0.036, 0x8e2f26, { seg: 5, m: 'metal' }); } for (let i = 0; i < 3; i++) { const a = i * 1.047; g.limb(0, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42, -Math.sin(a) * 0.42, 0.02, 0.02, 0x8e2f26, { seg: 5, m: 'metal' }); } g.cyl(0.06, 0.06, 0.16, 0, -0.08, 0, 0x33373a, { rz: Math.PI / 2, seg: 10, m: 'metal' }); };
const VOLANT = [1.02, 0.5, 0.62];
{
  const roue0 = MODELS.roue, piste = (g, e) => { const { x, z, R } = MANEGE[e]; g.cyl(R + 0.24, R + 0.26, 0.03, x, 0.02, z, 0xb89a70, { seg: 30, m: 'dirt' }); g.cyl(R - 0.2, R - 0.2, 0.035, x, 0.022, z, 0xa8957a, { seg: 26, m: 'cobble' }); };
  const foin = (g, x, z) => { g.ball(0.17, 0.12, 0.15, x, 0.08, z, 0xd6b45c, { det: 2, m: 'cloth' }); g.ball(0.1, 0.09, 0.1, x + 0.12, 0.05, z + 0.07, 0xc9a54e, { det: 1, m: 'cloth' }); }, auge = (g, x, z) => { g.box(0.42, 0.15, 0.2, x, 0.02, z, 0x8f8778, { m: 'stone' }); eauE(g, 0.34, 0.13, x, z, 0.165); };
  MODELS.roue = function (g, S, e, T, v, mask, f) { // mask 9 : loin de l'eau, pièces mobiles à part ; 10 : tout d'un bloc (vignette, emplacement)
    if (mask !== 9 && mask !== 10) return roue0(g, S, e, T, v, mask, f); if (e >= 6) return MODELS.centrale(g, S, f === 'autriche' ? 7 : e, T, v, 0, f === 'autriche' ? 'grece' : f);
    pad(g, 3, e); const tout = mask === 10;
    if (e === 5) { // moulin à vapeur : halle de brique, chaudière, cheminée, volant
      at(g, -0.4, 0, -0.3, 0, () => { g.box(1.7, 1.45, 1.6, 0, 0.02, 0, 0xb0654c, { m: 'brick' }); g.box(1.76, 0.07, 1.66, 0, 0.76, 0, 0xcfc7b4, { m: 'stone' }); for (const y of [0.24, 0.94]) for (let i = 0; i < 4; i++) { for (const s of [-1, 1]) g.box(0.2, 0.34, 0.04, -0.6 + i * 0.4, y, s * 0.805, 0x4a5a68, { m: 'glass' }); g.box(0.04, 0.34, 0.2, 0.855, y, -0.6 + i * 0.4, 0x4a5a68, { m: 'glass' }); } g.roof(1.78, 0.42, 1.7, 0, 1.47, 0, 0x5f676c, { m: 'tile', t: 0.06 }); g.limb(0.2, 1.75, 0.2, 0.2, 1.75, 1.0, 0.035, 0.035, PALE_BOIS, { seg: 5, m: 'plank' }); g.limb(0.2, 1.75, 0.95, 0.2, 1.1, 0.95, 0.008, 0.008, 0x26282a, { seg: 4 }); sac(g, 0.2, 0.95, 0.95); });
      stack(g, 1.08, -1.05, 2.75, 0.17); g.cyl(0.2, 0.2, 0.8, 1.02, 0.1, -0.42, 0x3f464a, { rx: Math.PI / 2, seg: 16, m: 'metal' }); g.box(0.36, 0.16, 0.7, 1.02, 0, -0.42, 0x9a5040, { m: 'brick' }); g.limb(1.02, 0.5, -0.4, 1.02, 0.5, 0.2, 0.035, 0.035, 0x5d686e, { seg: 7, m: 'metal' });
      const [x, y, z] = VOLANT; for (const s of [-1, 1]) g.box(0.07, y, 0.14, x + s * 0.13, 0, z, 0x3f464a, { m: 'metal' }); g.limb(x - 0.55, y, z, x + 0.16, y, z, 0.03, 0.03, 0x5d686e, { seg: 7, m: 'metal' }); if (tout) at(g, x, y, z, 0, () => volant(g));
      for (let i = 0; i < 5; i++) sac(g, -0.95 + (i % 3) * 0.18, 1.0, i > 2 ? 0.13 : 0); for (let i = 0; i < 7; i++) g.rock(0.07, 0.35 + (i % 3) * 0.12, 0.04, 1.1 + (i % 2) * 0.12, 0x232224, { k: i % 3, m: 'rock' }); g.flag(-1.32, 0, 1.32, 1.7, T, { w: 0.45 }); return;
    }
    const M = MANEGE[e]; if (e === 2) house(g, S, -0.85, -0.85, 1.0, 0.95, 0.68, 0, { door: 0.4 }); else if (e === 3) house(g, S, -0.62, -0.92, 1.5, 0.95, 1.05, 0, { fl: 2, door: 0.4 }); else { house(g, S, -0.3, -0.98, 2.2, 0.88, 1.3, 0, { fl: 2, door: 0.4 }); g.limb(M.x, 1.13, M.z - 0.5, M.x, 1.13, -0.6, 0.04, 0.04, 0x6e4c30, { seg: 8, m: 'plank' }); g.cyl(0.13, 0.13, 0.12, M.x, 1.07, M.z - 0.58, 0xb98d58, { rx: Math.PI / 2, seg: 12, m: 'plank' }); }
    piste(g, e); if (e === 2) g.cyl(0.33, 0.36, 0.24, M.x, 0.02, M.z, 0x9a9184, { seg: 20, m: 'stone' }); else if (e === 3) { g.cyl(0.6, 0.62, 0.14, M.x, 0.02, M.z, 0x9a9184, { seg: 26, m: 'stone' }); g.cyl(0.54, 0.54, 0.012, M.x, 0.155, M.z, 0xd8b566, { seg: 26 }); } else g.cyl(0.2, 0.24, 0.12, M.x, 0.02, M.z, 0x9a9184, { seg: 16, m: 'stone' });
    if (e === 4) for (const s of [-1, 1]) { g.limb(M.x + s * 1.02, 0, -0.42, M.x + s * 1.02, 1.55, -0.42, 0.045, 0.04, PALE_BOIS, { seg: 6, m: 'plank' }); if (s > 0) { g.limb(M.x - 1.02, 1.55, -0.42, M.x + 1.02, 1.55, -0.42, 0.045, 0.045, PALE_BOIS, { seg: 6, m: 'plank' }); g.limb(M.x, 1.55, -0.42, M.x, 1.55, M.z + 0.08, 0.045, 0.045, PALE_BOIS, { seg: 6, m: 'plank' }); } }
    foin(g, -1.12, 0.1); auge(g, -1.08, 0.5); for (let i = 0; i < (e > 2 ? 5 : 3); i++) sac(g, -1.2 + (i % 3) * 0.18, 0.92, i > 2 ? 0.13 : 0); if (e < 4) meule(g, 1.18, -0.82, -0.4); else { crate(g, 1.18, -0.95); } barrel(g, e > 2 ? 0.5 : 0.1, -0.92);
    if (tout) at(g, M.x, 0, M.z, -0.5, () => { tournant(g, e); if (e === 3) at(g, -0.42, 0.45, 0, 0, () => meuleDebout(g)); for (let i = 0; i < M.n; i++) at(g, 0, 0, 0, i * Math.PI, () => aneFixe(g, T, M.R, 0, Math.PI)); }); g.flag(-1.32, 0, 1.32, 1.6, T, { w: 0.45 });
  };
}
{ const f = aspectEnergie; aspectEnergie = function (b, p) { return b.t === 'roue' && typeof G !== 'undefined' && loinEau(G.S, b) ? 9 : f(b, p); }; }
{
  const R = Renderer.prototype, sync = R.syncBuildings, fantome = R.setGhost, vign = R.makeIcons;
  R.syncBuildings = function () {
    sync.call(this); const S = this.S; if (!S || !S.surRive) return; const n = performance.now() / 1000, dt = Math.min(0.1, n - (this.aneT || n)); this.aneT = n; const va = typeof G === 'undefined' || G.state !== 'pause';
    for (const b of S.blds.values()) {
      if (b.t !== 'roue') continue; const m = this.bm.get(b.id); if (!m) continue; const e = b.niv || 2, T = TEAM[b.o].hex, k = b.p >= 1 && e < 6 && aspectEnergie(b, S.players[b.o]) === 9 ? e + '|' + T : '';
      if ((m.userData.ak || '') !== k) {
        m.userData.ak = k; if (m.userData.an) m.remove(m.userData.an.g); m.userData.an = null;
        if (k) {
          const g = new T3.Group(), A = { g, P: [] }, pose = (geo, par, x, y, z) => { const r = new T3.Mesh(geo, this.mat); r.castShadow = r.receiveShadow = true; r.customDepthMaterial = this.dmat; r.position.set(x, y, z); par.add(r); return r; };
          if (e === 5) { A.vol = pose(pieceA('vol', volant), g, 0, 0, 0); g.position.set(...VOLANT); } else {
            const M = MANEGE[e]; g.position.set(M.x, 0, M.z); g.rotation.y = b.id * 1.7; pose(pieceA('tour' + e, (x) => tournant(x, e)), g, 0, 0, 0); if (e === 3) A.meule = pose(pieceA('meule', meuleDebout), g, -0.42, 0.45, 0);
            for (let i = 0; i < M.n; i++) { const a = new T3.Group(), s = i ? -1 : 1; a.position.set(M.R * s, 0.03, 0); a.rotation.y = i ? 0 : Math.PI; a.scale.setScalar(ECH_ANE); g.add(a); pose(pieceA('corps' + T, (x) => corpsAne(x, T)), a, 0, 0, 0); for (const [px, pz, av, ph] of PATTES) A.P.push([pose(pieceA('patte' + av, (x) => patteAne(x, av)), a, px, HANCHE, pz), ph + i]); }
          }
          m.add(g); m.userData.an = A;
        }
      }
      const A = m.userData.an; if (!A || !m.visible || !va) continue; if (A.vol) { A.vol.rotation.x += 2.2 * dt; if (Math.random() < 0.12 && (S.sees(b.x, b.z) || this.reveal)) this.parts.add('smoke', b.x + 1.08, m.position.y + 2.85, b.z - 1.05, 0.5); continue; }
      const M = MANEGE[e], w = M.v * dt; A.g.rotation.y += w; A.ph = (A.ph || 0) + w * M.R * 11; if (A.meule) A.meule.rotation.x += (w * 0.42) / 0.3; for (const [r, ph] of A.P) r.rotation.x = Math.sin(A.ph + ph) * 0.36;
    }
  };
  R.setGhost = function (t, cells, o) { if (t === 'roue' && this.S.surRive && this.S.prof) for (const c of cells) c.m = this.S.presEau(c.i, c.j, BUILDINGS.roue.size) || this.S.aRive(this.S.human) ? 3 : 10; return fantome.call(this, t, cells, o); };
  R.icone = ((ic) => function (e) { if (!loinEau(this.S, e)) return ic.call(this, e); const p = this.S.players[e.o], n = Math.min(7, Math.max(2, e.niv || p.era)), c = ['ane', p.f, n, TEAM[e.o].hex].join(), Z = this.icA || (this.icA = {}); if (!Z[c]) { const garde = this.icons, h = MODELS.roue; this.icons = {}; this.anePour = n; this.makeIcons(p.f, e.o, n, 'b_roue'); this.anePour = 0; Z[c] = this.icons.b_roue; this.icons = garde; } return Z[c]; })(R.icone);
}
/* ---------- textes et boutons ---------- */
{
  const f = texteEnergie; texteEnergie = function (S, b) { return f(S, b) + (loinEau(S, b) && b.niv < 5 ? (b.niv === 4 ? ', deux ânes au travail' : ', un âne au travail') : ''); };
  const U = UI, avant = { fiche: U.fiche, actions: U.actions, ghost: U.ghost }, vivre = (e) => (ETAPES.roue[e][2] ? ' Donne ' + parMin(ETAPES.roue[e][2]) + '.' : ' Alimente ' + batis(ETAPES.roue[e][3]) + '.'), sec = (S) => S.surRive && S.prof && !S.aRive(S.human);
  const image = (S, e) => { const p = S.players[S.human]; return G.R.icone({ t: 'roue', o: p.i, id: 0, niv: e, i: -99, j: -99 }); };
  Object.assign(U, {
    fiche(t) {
      const q = avant.fiche.call(this, t), S = this.S; if (t !== 'roue' || !sec(S)) return q; const e = Math.max(2, etapeDe('roue', this.me.era)), N = bname('ane', e, this.me.f); q.label = q.name = N; q.img = image(S, e);
      q.desc = ANE[e][1] + vivre(e) + (e < 5 ? ' Pas de rivière près de ton pays : il se bâtit n’importe où. Au bord d’une eau plus lointaine, ce serait un moulin à eau.' : '') + (e < 7 ? ' Se modernise à chaque époque.' : ''); return q;
    },
    actions(E) {
      const a = avant.actions.call(this, E), S = this.S, b = E[0]; if (E.length !== 1 || !b || b.u || b.o !== S.human || !loinEau(S, b)) return a; const n = S.suite(b), q = n && a.find((x) => x.id === 'mod' + n); if (q) { q.label = bname('ane', n, this.me.f); q.name = 'Moderniser : ' + q.label; q.desc = ANE[n][1] + vivre(n) + ' Le bâtiment travaille pendant les travaux.'; } return a;
    },
    ghost() { avant.ghost.call(this); const m = this.mode, S = this.S; if (m && m.t === 'roue' && m.cells && sec(S) && !$('pl-ok').disabled) { const q = m.cells[0], n = bname(S.presEau(q.i, q.j, BUILDINGS.roue.size) ? 'roue' : 'ane', Math.max(2, etapeDe('roue', this.me.era)), this.me.f); $('plt').textContent = (this.souris ? 'Clique pour bâtir : ' : 'Glisse ou touche pour placer : ') + n; } },
  });
}
{ const P = Sim.prototype, f = P.manque; P.manque = function (p) { const r = f.call(this, p); if (typeof r !== 'string' || !r.startsWith('Modernise d’abord ta roue')) return r; for (const b of this.blds.values()) if (b.o === p.i && b.t === 'roue' && !loinEau(this, b)) return r; return 'Modernise d’abord ton moulin en centrale électrique'; }; } // même réponse pour les règles : seul le texte change
{ const g = buildingGeo; buildingGeo = function (t, f, era, team, v, mask) { return g(t, f, era, team, v, t === 'roue' && mask === 3 && typeof G !== 'undefined' && G.R && G.R.anePour ? 10 : mask); }; }
