/* European Empire — défense sol-air, côté écran : modèles de la batterie fixe, antenne qui tourne, batterie mobile commandée depuis l'onglet Défense. Aucune règle ici.
   À charger après casernes et menus, avant main. */
'use strict';
{
  const BET = 0xb3b2a8, SAC = 0xb5a67e, KAKI = 0x5f6a49, GRIS = 0x8b9490, NOIR = 0x33393b, S = { m: 'steel' }, MIS = 0xe9e7dd;
  const penche = (g, a, fn) => { const k = g.xf; g.xf = (k ? k.clone() : new T3.Matrix4()).multiply(new T3.Matrix4().makeRotationX(-a)); fn(); g.xf = k; }; // l'avant (+z) se lève
  const missile = (g, x, y, z0, L, r, c = MIS) => { g.limb(x, y, z0, x, y, z0 + L * 0.8, r, r, c, { m: 'steel', seg: 9 }); g.limb(x, y, z0 + L * 0.8, x, y, z0 + L, r, r * 0.08, 0x55606a, { m: 'steel', seg: 9 }); for (const [q, l] of [[0.06, 3], [0.45, 2.4]]) { g.box(r * 2 * l, 0.008, L * 0.13, x, y, z0 + L * q, 0xc9c8bf, S); g.box(0.008, r * 2 * l, L * 0.13, x, y - r * l, z0 + L * q, 0xc9c8bf, S); } };
  const affut = (g, h, c) => { g.cyl(0.3, 0.36, 0.09, 0, 0.03, 0, BET, { seg: 16, m: 'concrete' }); g.cyl(0.17, 0.22, h, 0, 0.1, 0, c, { seg: 14, m: 'steel' }); };
  const LANCEURS = {
    crotale(g) { const c = 0x6a7253; affut(g, 0.3, c); g.box(0.34, 0.3, 0.34, 0, 0.4, 0, c, { ...S, taper: 0.9 }); for (const s of [-1, 1]) at(g, s * 0.34, 0.58, -0.32, 0, () => penche(g, 0.42, () => { for (let i = 0; i < 4; i++) { const x = (i % 2 - 0.5) * 0.17, y = (i > 1 ? 1 : 0) * 0.17; g.box(0.155, 0.155, 0.8, x, y, 0.35, c, S); g.box(0.12, 0.12, 0.012, x, y + 0.017, 0.757, NOIR, S); } })); g.cyl(0.12, 0.12, 0.07, 0, 0.72, 0.1, 0xd7d9d3, { seg: 16, m: 'steel' }); g.box(0.14, 0.1, 0.06, 0, 0.55, 0.19, 0x41545f, { m: 'glass' }); },
    spada(g, k = 0) { const c = k ? 0x7a7a5c : 0x6f7a63; affut(g, 0.3, c); g.box(0.5, 0.1, 0.44, 0, 0.4, 0, c, S); for (const s of [-1, 1]) g.box(0.05, 0.34, 0.3, s * 0.31, 0.42, 0, c, S); at(g, 0, 0.5, -0.42, 0, () => penche(g, 0.48, () => { for (let i = 0; i < 6; i++) { const x = ((i % 3) - 1) * 0.19, y = i > 2 ? 0.19 : 0; g.box(0.175, 0.175, 1.02, x, y, 0.42, c, S); g.box(0.145, 0.145, 0.012, x, y + 0.015, 0.937, i % 2 ? 0xd9d6c8 : 0xc8c5b6, S); } for (const z of [0.1, 0.45, 0.8]) g.box(0.6, 0.02, 0.03, 0, 0.375, z, NOIR, S); })); },
    rapier(g) { const c = 0x5c6748; affut(g, 0.24, c); g.box(0.46, 0.2, 0.46, 0, 0.34, 0, c, S); g.ball(0.17, 0.2, 0.17, 0, 0.62, 0, 0xc9cbbd, { det: 2, m: 'plaster' }); for (const s of [-1, 1]) { g.box(0.16, 0.05, 0.1, s * 0.29, 0.5, 0, c, S); at(g, s * 0.4, 0.42, -0.3, 0, () => penche(g, 0.4, () => { for (let i = 0; i < 4; i++) { const y = i * 0.12; g.box(0.02, 0.02, 0.7, -s * 0.05, y, 0.3, NOIR, S); missile(g, s * (i % 2 ? 0.07 : 0.02), y + 0.03, -0.12, 0.95, 0.026); } })); } },
    hawk(g) { const c = KAKI; affut(g, 0.22, c); g.box(0.42, 0.16, 0.62, 0, 0.32, 0, c, S); for (const s of [-1, 1]) g.limb(s * 0.17, 0.42, 0.12, s * 0.17, 0.74, 0.14, 0.025, 0.025, c, { ...S, seg: 6 }); at(g, 0, 0.32, -0.5, 0, () => penche(g, 0.62, () => { for (const x of [-0.27, 0, 0.27]) { const y = x ? 0 : 0.13; g.box(0.05, 0.05, 1.15, x, y - 0.02, 0.55, c, S); missile(g, x, y + 0.13, -0.05, 1.42, 0.062, 0xf0eee6); } g.box(0.62, 0.05, 0.06, 0, -0.05, 0.35, c, S); g.box(0.62, 0.05, 0.06, 0, -0.05, 0.85, c, S); })); },
    neva(g) { const c = 0x5a6644; affut(g, 0.3, c); g.box(0.5, 0.18, 0.5, 0, 0.4, 0, c, S); g.limb(-0.45, 0.62, 0, 0.45, 0.62, 0, 0.05, 0.05, c, { ...S, seg: 8 }); at(g, 0, 0.3, -0.55, 0, () => penche(g, 0.6, () => { for (const x of [-0.4, -0.14, 0.14, 0.4]) { g.box(0.045, 0.05, 1.05, x, 0, 0.5, c, S); g.limb(x, 0.13, -0.12, x, 0.13, 0.4, 0.075, 0.075, 0x8e9689, { ...S, seg: 9 }); g.box(0.22, 0.008, 0.12, x, 0.13, -0.05, 0x8e9689, S); missile(g, x, 0.13, 0.38, 1.0, 0.045, 0xdedfd6); } })); },
    zwilling(g) { const c = 0x5e6849; affut(g, 0.2, c); g.box(0.5, 0.26, 0.6, 0, 0.3, -0.05, c, S); for (const s of [-1, 1]) { g.box(0.07, 0.3, 0.34, s * 0.29, 0.44, 0, c, S); g.box(0.13, 0.2, 0.26, s * 0.4, 0.5, -0.05, 0x6d7756, S); at(g, s * 0.16, 0.58, -0.12, 0, () => penche(g, 0.7, () => { g.box(0.1, 0.12, 0.44, 0, 0, 0.05, NOIR, S); g.limb(0, 0.06, 0.2, 0, 0.06, 1.3, 0.03, 0.022, NOIR, { ...S, seg: 8 }); g.limb(0, 0.06, 1.24, 0, 0.06, 1.36, 0.036, 0.036, NOIR, { ...S, seg: 8 }); })); } g.box(0.18, 0.24, 0.05, 0, 0.56, -0.38, c, S); },
    canon(g, L = 1.5, c = 0x6b7152) { g.cyl(0.32, 0.36, 0.06, 0, 0.03, 0, BET, { seg: 16, m: 'concrete' }); for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.571; g.limb(0, 0.12, 0, Math.sin(a) * 0.62, 0.06, Math.cos(a) * 0.62, 0.05, 0.035, c, { ...S, seg: 6 }); g.cyl(0.07, 0.07, 0.03, Math.sin(a) * 0.62, 0.03, Math.cos(a) * 0.62, c, { ...S, seg: 9 }); } g.cyl(0.11, 0.17, 0.46, 0, 0.08, 0, c, { ...S, seg: 12 }); g.box(0.24, 0.24, 0.3, 0, 0.5, -0.02, c, S); for (const s of [-1, 1]) { g.box(0.03, 0.42, 0.42, s * 0.22, 0.5, 0.14, c, S); g.cyl(0.07, 0.07, 0.02, s * 0.2, 0.44, -0.16, NOIR, { ...S, seg: 10 }); } at(g, 0, 0.72, -0.3, 0, () => penche(g, 0.85, () => { g.box(0.15, 0.17, 0.42, 0, -0.07, 0.05, NOIR, S); g.limb(0, 0.02, 0.2, 0, 0.02, L * 0.55, 0.055, 0.05, c, { ...S, seg: 9 }); g.limb(0, 0.02, L * 0.5, 0, 0.02, L, 0.036, 0.026, c, { ...S, seg: 9 }); g.limb(0, -0.07, 0.2, 0, -0.07, L * 0.5, 0.035, 0.035, NOIR, { ...S, seg: 7 }); })); },
  };
  const PAYS = { france: ['crotale', 1.35, 0x6d7355], angleterre: ['rapier', 1.55, 0x596346], italie: ['spada', 1.7, 0x7b7d60], allemagne: ['hawk', 1.7, 0x6b6f63], espagne: ['spada', 1.65, 0x777a5a, 1], grece: ['hawk', 1.7, 0x6f6f55], autriche: ['zwilling', 1.15, 0x6a7062], russie: ['neva', 1.6, 0x55613f] };
  MODELS.solair = function (g, S0, e, T, v, mask, f) {
    const P = PAYS[f] || PAYS.france, n = 18; pad(g, 2, e, 0xa3a298);
    if (e < 7) { // position de tir : anneau de sacs de sable, caisses d'obus
      for (let h = 0; h < 3; h++) for (let i = 0; i < n; i++) { const a = ((i + (h % 2) / 2) / n) * 6.2832; if (Math.cos(a) > 0.9) continue; at(g, Math.sin(a) * 0.82, 0.07 + h * 0.105, Math.cos(a) * 0.82, a, () => g.ball(0.15, 0.062, 0.085, 0, 0, 0, h % 2 ? SAC : 0xa99a72, { det: 1, m: 'cloth' })); }
      LANCEURS.canon(g, P[1], P[2]); crate(g, 0.52, -0.32, 0.18); crate(g, 0.55, -0.1, 0.15, 0.8); for (let i = 0; i < 4; i++) g.cyl(0.02, 0.032, 0.2, -0.6 + i * 0.075, 0.03, -0.42, 0xc49a45, { seg: 7, m: 'metal' });
    } else { // site bétonné : merlons, lanceur du pays, poste de tir et sa petite antenne
      for (const [x, z, w, d] of [[-0.86, 0, 0.12, 1.7], [0.86, 0, 0.12, 1.7], [0, -0.86, 1.84, 0.12]]) g.box(w, 0.36, d, x, 0, z, BET, { m: 'concrete' }); for (const s of [-1, 1]) g.box(0.42, 0.36, 0.12, s * 0.71, 0, 0.86, BET, { m: 'concrete' });
      for (let i = 0; i < 5; i++) g.box(0.13, 0.012, 0.08, -0.36 + i * 0.18, 0.028, 0.86, i % 2 ? 0x2c2e2e : 0xe0b437);
      at(g, 0.08, 0, 0.12, -0.35, () => LANCEURS[P[0]](g, P[3])); g.box(0.42, 0.34, 0.36, -0.55, 0.03, -0.55, KAKI, { m: 'steel' }); g.box(0.44, 0.03, 0.38, -0.55, 0.37, -0.55, 0x4c5640, { m: 'steel' }); g.box(0.12, 0.24, 0.012, -0.62, 0.04, -0.365, 0x434c38, { m: 'steel' }); g.box(0.1, 0.07, 0.012, -0.45, 0.2, -0.365, 0x4a5f6d, { m: 'glass' }); g.cyl(0.025, 0.035, 0.42, -0.55, 0.4, -0.55, GRIS, { seg: 7, m: 'steel' });
    }
    fixe(g, 'solair', e, T, mask); g.flag(0.78, 0.0, -0.78, 1.35, T, { w: 0.4 });
  };
  MOBILES.solair = { 7: [[(g, T) => { g.box(0.44, 0.2, 0.035, 0, 0, 0, 0xdfe1da, { m: 'steel', rx: -0.15 }); g.box(0.46, 0.03, 0.05, 0, 0.2, -0.02, T, { m: 'steel' }); g.box(0.1, 0.1, 0.1, 0, 0.03, -0.05, 0x7b8589, { m: 'steel' }); }, [-0.55, 0.82, -0.55], 'y', 2.2]] };
  const avant = aspectEnergie; aspectEnergie = function (b, p) { return b.t === 'solair' ? 1 : avant(b, p); };
}
{
  const U = UI, actions = U.actions;
  Object.assign(U, {
    batteriesMobiles() { const S = this.S, p = this.me; return [...S.blds.values()].filter((b) => b.o === p.i && b.p >= 1 && formable(S.o, 'sam', b.t, p.era)); }, // ateliers et bases capables de la former
    actions(E) {
      const a = actions.call(this, E), S = this.S, p = this.me, e = E[0]; if (!e || !e.u || this.tab !== 2 || !S.solairOk || p.era < 6 || !E.every((u) => u.o === S.human && u.t === 'colon')) return a;
      const D = UF('sam', 7, p.f), c = S.cost(p, 'u', 'sam'), i = a.findIndex((q) => q.id === 'bsolair'); a.splice(i < 0 ? a.length : i + 1, 0, { id: 'sammob', img: G.R.icons.u_sam, label: D.name, cost: c, off: p.era < 7 && 'Époque requise : ' + ERAS[7].name, name: 'Batterie mobile : ' + D.name, desc: D.desc + ' Formée par ta base militaire ou ton atelier le plus libre.', fn: () => this.commandeSam(c, D) }); return a;
    },
    commandeSam(c, D) {
      const S = this.S, L = this.batteriesMobiles(); if (!L.length) { const t = S.o.v >= V_TERRE ? 'basemil' : 'siege'; this.toast('Il faut d’abord : ' + bname(t, this.me.era, this.me.f), 'bad'); return this.startPlace(t); }
      const b = L.reduce((x, y) => (y.q.length < x.q.length ? y : x)), r = S.can(this.me, c) ? this.tente(c, 'former', b.id, 'sam') : 'res'; this.res(r, c, 'File pleine'); if (r === 'ok') this.toast(D.name + ' en production : ' + bname(b.t, this.me.era, this.me.f), 'non');
    },
  });
}
