/* European Empire — base militaire et radar fixe, côté écran : modèles, antenne qui tourne, onglets de la base. Aucune règle de jeu ici.
   À charger après engins, energie_vues, mineurs_vues et profondeur_vues, avant main. */
'use strict';
{
  const BET = 0xb9b8b0, VERT = 0x5d6749, ACI = 0x6d777b;
  const peint = (g, i0, T) => { const c = new T3.Color(T); for (let i = i0; i < g.m.length; i += 4) { if (g.m[i] === MAT.team) { const k = (i / 4) * 3; g.m[i] = MAT.cloth; g.c[k] = c.r; g.c[k + 1] = c.g; g.c[k + 2] = c.b; } g.m[i + 1] = 0; } }; // un bâtiment ne connaît pas la matière du joueur : sa couleur y est peinte
  const gare = (g, f, t, x, z, ry, s, T) => { const m = UF(t, 7, f).m, i0 = g.m.length; if (!UMODEL[m]) return; at(g, x, 0.03, z, ry, () => { g.xf.multiply(new T3.Matrix4().makeScale(s, s, s)); _modele = m; UMODEL[m](g); }); peint(g, i0, T); }; // le vrai matériel du pays, à l'arrêt
  const baraque = (g, x, z, ry) => at(g, x, 0, z, ry, () => { g.box(1.15, 0.36, 0.5, 0, 0.02, 0, 0xc9c2ac, { m: 'plaster' }); g.box(1.17, 0.09, 0.52, 0, 0.02, 0, 0x8f8a7a, { m: 'concrete' }); g.gable(1.15, 0.2, 0.5, 0, 0.38, 0, 0xc9c2ac, { m: 'plaster' }); g.roof(1.25, 0.21, 0.6, 0, 0.385, 0, VERT, { m: 'steel', t: 0.025 }); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) if (s < 0 || k !== 2) g.box(0.12, 0.13, 0.012, -0.44 + k * 0.22, 0.17, s * 0.252, 0x4a5f6d, { m: 'glass' }); g.box(0.15, 0.27, 0.02, 0, 0.03, 0.252, 0x4b5442, { m: 'steel' }); });
  const grille = (g, x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.3)); g.box(x0 === x1 ? 0.07 : L, 0.13, x0 === x1 ? L : 0.07, (x0 + x1) / 2, 0, (z0 + z1) / 2, BET, { m: 'concrete' }); for (let i = 0; i <= n; i++) g.cyl(0.011, 0.011, 0.34, x0 + ((x1 - x0) * i) / n, 0.12, z0 + ((z1 - z0) * i) / n, 0x7c8589, { seg: 5, m: 'steel' }); for (const y of [0.24, 0.34, 0.45]) g.limb(x0, y, z0, x1, y, z1, 0.005, 0.005, 0x8f989b, { seg: 3, m: 'steel' }); };
  Object.assign(MODELS, {
    basemil(g, S, e, T, v, mask, f) {
      const q = 1.86; pad(g, 4, 7, 0xa7a79f); g.box(2.05, 0.012, 1.5, 0.82, 0.028, 0.72, 0x6f7173, { m: 'concrete' }); g.box(0.62, 0.014, 0.62, 0, 0.027, 1.6, 0x6f7173, { m: 'concrete' });
      grille(g, -q, -q, q, -q); grille(g, -q, -q, -q, q); grille(g, q, -q, q, q); grille(g, -q, q, -0.4, q); grille(g, 0.4, q, q, q);
      at(g, -1.0, 0, -1.2, 0, () => { modern(g, S, 1.45, 0.85, 0, { fl: 3, door: 0.36 }); banner(g, 0.5, 0.5, 0.445, 0.24, 0.75, T); g.limb(-0.5, 1.45, 0, -0.5, 2.5, 0, 0.02, 0.008, 0xc9493a, { m: 'steel', seg: 6 }); for (const y of [1.8, 2.1]) g.box(0.2, 0.012, 0.012, -0.5, y, 0, 0xd9dbda, { m: 'steel' }); radar(g, 0.42, 1.42, 0.05); }); // état-major
      hall(g, S, 0.92, -1.12, 1.6, 1.25, 0.78, 0, { con: 1 }); // atelier des blindés
      baraque(g, -1.22, -0.18, 0); baraque(g, -1.22, 0.62, 0);
      gare(g, f, 'cavalier', 0.12, 0.42, 0, 0.62, T); gare(g, f, 'blinde', 0.72, 0.42, 0, 0.62, T); gare(g, f, 'artillerie', 1.36, 0.45, 0, 0.58, T);
      for (const x of [-0.2, 0.42, 1.04, 1.7]) g.box(0.018, 0.008, 0.95, x, 0.04, 0.45, 0xe9e7da);
      for (let i = 0; i < 6; i++) gare(g, f, i % 3 === 1 ? 'archer' : 'epeiste', -0.98 + (i % 3) * 0.24, 1.2 + Math.floor(i / 3) * 0.3, 0.12, 0.5, T); // une section au rassemblement
      g.box(0.24, 0.42, 0.24, 0.56, 0, 1.56, 0xd8d6cc, { m: 'concrete' }); g.box(0.18, 0.15, 0.25, 0.56, 0.21, 1.565, 0x4a5f6d, { m: 'glass' }); g.box(0.32, 0.03, 0.32, 0.56, 0.42, 1.56, VERT, { m: 'steel' }); // poste de garde et barrière levante
      g.box(0.07, 0.2, 0.07, 0.36, 0, 1.86, 0x3f4649, { m: 'steel' }); for (let k = 0; k < 6; k++) g.box(0.115, 0.03, 0.025, 0.28 - k * 0.115, 0.2, 1.86, k % 2 ? 0xf2efe6 : 0xc23b2c, { m: 'steel' });
      at(g, 1.55, 0, 1.52, 0, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) g.limb(a * 0.17, 0, b * 0.17, a * 0.12, 1.15, b * 0.12, 0.02, 0.018, ACI, { m: 'steel', seg: 5 }); for (const y of [0.35, 0.75]) for (const a of [-1, 1]) { g.box(0.3, 0.014, 0.014, 0, y, a * 0.15, ACI, { m: 'steel' }); g.box(0.014, 0.014, 0.3, a * 0.15, y, 0, ACI, { m: 'steel' }); } g.box(0.42, 0.03, 0.42, 0, 1.15, 0, ACI, { m: 'steel' }); g.box(0.34, 0.14, 0.34, 0, 1.18, 0, VERT, { m: 'steel' }); g.box(0.32, 0.13, 0.32, 0, 1.32, 0, 0x4a5f6d, { m: 'glass' }); g.hip(0.46, 0.1, 0.46, 0, 1.45, 0, VERT, { m: 'steel' }); }); // mirador
      crate(g, 0.28, -0.2, 0.17); crate(g, 0.06, -0.24, 0.14, 0.7); drum(g, 1.72, -0.28, VERT); drum(g, 1.52, -0.3, VERT);
      g.flag(-0.4, 0, 1.55, 2.0, T, { w: 0.62, fh: 0.4 });
    },
    radarfixe(g, S, e, T, v, mask) {
      pad(g, 2, e, 0xa3a298);
      if (e < 7) { // station des années 1940 : abri bétonné, pylône d'acier, antenne à dipôles
        g.box(1.0, 1.35, 0.72, -0.28, -0.9, 0.42, BET, { m: 'concrete', taper: 0.92 }); g.box(1.02, 0.07, 0.74, -0.28, 0.45, 0.42, 0xa5a49a, { m: 'concrete' }); g.box(0.2, 0.32, 0.03, -0.28, 0.02, 0.79, 0x4b5442, { m: 'steel' }); for (const s of [-1, 1]) g.box(0.16, 0.06, 0.02, -0.28 + s * 0.3, 0.28, 0.77, 0x1b1f20);
        pylone4(g, 0.2, -0.35, 0.36, 0.13, 2.1, 0x59635a); g.box(0.42, 0.05, 0.42, 0.2, 2.1, -0.35, ACI, { m: 'steel' }); for (let i = 0; i < 9; i++) g.ball(0.1, 0.07, 0.08, 0.36 + (i % 3) * 0.17, 0.05 + Math.floor(i / 3) * 0.09, 0.68, 0xb5a67e, { det: 1, m: 'cloth' });
      } else { // station d'aujourd'hui : local technique, tour, antenne plane tournante, dôme de relais
        g.box(0.95, 0.5, 0.7, -0.35, 0.03, 0.42, 0xdadbd6, { m: 'concrete' }); g.box(1.0, 0.05, 0.75, -0.35, 0.53, 0.42, 0x9ba1a2, { m: 'steel' }); g.box(0.18, 0.34, 0.02, -0.55, 0.03, 0.775, 0x59646a, { m: 'steel' }); g.box(0.3, 0.12, 0.02, -0.18, 0.28, 0.775, 0x4a5f6d, { m: 'glass' }); for (const x of [-0.6, -0.3]) g.box(0.2, 0.12, 0.22, x, 0.58, 0.35, 0xc4c6c6, { m: 'steel' });
        g.box(0.52, 2.95, 0.52, 0.2, -0.9, -0.4, 0xd5d5ce, { m: 'concrete', taper: 0.8 }); for (let k = 0; k < 3; k++) g.box(0.1, 0.16, 0.02, 0.2, 0.45 + k * 0.5, -0.145 - k * 0.018, 0x4a5f6d, { m: 'glass' }); g.cyl(0.42, 0.34, 0.09, 0.2, 2.03, -0.4, 0xb4b9b9, { seg: 16, m: 'steel' }); for (let k = 0; k < 12; k++) { const a = k * 0.5236; g.cyl(0.008, 0.008, 0.15, 0.2 + Math.cos(a) * 0.4, 2.12, -0.4 + Math.sin(a) * 0.4, 0xe6e4da, { seg: 4, m: 'steel' }); }
        g.cyl(0.2, 0.24, 0.12, 0.62, 0.03, 0.5, BET, { seg: 14, m: 'concrete' }); g.ball(0.27, 0.27, 0.27, 0.62, 0.36, 0.5, 0xf1f1ec, { det: 3, m: 'plaster' });
      }
      grille(g, -0.92, -0.92, 0.92, -0.92); grille(g, -0.92, -0.92, -0.92, 0.92); grille(g, 0.92, -0.92, 0.92, 0.92); grille(g, -0.92, 0.92, -0.62, 0.92); grille(g, -0.1, 0.92, 0.92, 0.92);
      fixe(g, 'radarfixe', e, T, mask); g.flag(-0.8, 0, -0.75, 1.5, T, { w: 0.42 });
    },
  });
  MOBILES.radarfixe = {
    6: [[(g) => { g.cyl(0.035, 0.05, 0.5, 0, 0, 0, 0x4b565c, { seg: 8, m: 'steel' }); const y0 = 0.32, W = 0.62, H = 0.92; for (let i = 0; i <= 6; i++) g.box(0.018, H, 0.018, -W + (i * W) / 3, y0, 0.05, 0x59635a, { m: 'steel' }); for (let k = 0; k <= 5; k++) g.box(W * 2, 0.018, 0.018, 0, y0 + (k * H) / 5, 0.05, 0x59635a, { m: 'steel' }); for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) { const x = -W + ((i + 0.5) * W) / 3, y = y0 + ((k + 0.6) * H) / 4.2; g.limb(x, y, 0.05, x, y, 0.17, 0.007, 0.007, 0xc9ced0, { seg: 4, m: 'metal' }); g.box(0.012, 0.15, 0.012, x, y - 0.075, 0.17, 0xc9ced0, { m: 'metal' }); } for (const s of [-1, 1]) g.limb(0, 0.3, -0.12, s * 0.4, y0 + 0.6, 0.04, 0.014, 0.014, 0x4b565c, { seg: 5, m: 'steel' }); }, [0.2, 2.13, -0.35], 'y', 0.7]],
    7: [[(g, T) => { g.cyl(0.13, 0.16, 0.16, 0, 0, 0, 0x7b8589, { seg: 14, m: 'steel' }); g.box(0.3, 0.16, 0.34, 0, 0.14, -0.05, 0x8d979a, { m: 'steel' }); at(g, 0, 0.26, 0.1, 0, () => { g.box(1.36, 0.86, 0.09, 0, 0, 0, 0xe7e9e5, { m: 'steel', rx: -0.16 }); for (let i = 0; i < 9; i++) g.box(1.3, 0.012, 0.02, 0, 0.07 + i * 0.09, 0.048 - (i - 4) * 0.0145, 0x9aa4a8, { m: 'steel', rx: -0.16 }); }); for (const s of [-1, 1]) g.limb(s * 0.12, 0.2, -0.18, s * 0.42, 0.8, -0.02, 0.022, 0.018, 0x6d777b, { seg: 6, m: 'steel' }); g.box(0.9, 0.07, 0.07, 0, 1.12, 0.0, T, { m: 'steel' }); }, [0.2, 2.12, -0.4], 'y', 1.1]],
  };
  const avant = aspectEnergie; aspectEnergie = function (b, p) { return b.t === 'radarfixe' ? 1 : avant(b, p); };
}
/* la base militaire et la base déployée rangent leurs unités par genre : un onglet, puis l'unité */
{
  const U = UI, actions = U.actions;
  Object.assign(U, {
    groupeBase() { return CORPS_TERRE[this.vueB] ? this.vueB : 'inf'; },
    ongletsBase(E) { const S = this.S, e = E[0]; if (!(S.o.v >= V_TERRE) || !E.every((b) => !b.u && b.t === e.t) || !(e.t === 'basemil' || e.t === 'campement') || e.p < 1) return null; return Object.keys(CORPS_TERRE).map((k) => [k, CORPS_NOM[k]]); },
    actions(E) {
      const a = actions.call(this, E); if (!a.length || !this.ongletsBase(E)) return a; const L = CORPS_TERRE[this.groupeBase()], u = L.map((t) => a.find((q) => q.id === 'u' + t)).filter(Boolean), i = a.findIndex((q) => /^u/.test(q.id) && UNITS[q.id.slice(1)]), r = a.filter((q) => !(q.id[0] === 'u' && UNITS[q.id.slice(1)]));
      r.splice(i < 0 ? r.length : i, 0, ...u); return r;
    },
  });
}
