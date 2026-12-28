/* European Empire — carte d'Europe : vraies côtes, montagnes, fleuves et un départ par peuple, chez lui. Aucune dépendance à l'affichage.
   Le tracé vient de europe_trace3.js et europe_trace4.js (fleuves) ; les autres servent aux anciennes sauvegardes. La graine ne change que les bois et les gisements. */
'use strict';
let EUROPE_T = EUROPE_V[4]; // tracé en service ; chaque partie sauvegardée garde celui de sa version
const EUROPE = {
  regle(o) { EUROPE_T = EUROPE_V[o.v >= 13 ? 4 : o.v >= 11 ? 3 : o.v >= 6 ? 2 : o.v >= 4 ? 1 : 0]; EUROPE.fin = o.v >= 6; },
  /* distance à la côte en cases : positive à terre, négative en mer */
  cote: (() => { const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; return (u, v) => {
    const N = EUROPE_T.n, w = N + 1; let G = EUROPE_T.g; if (!G) { G = EUROPE_T.g = new Float32Array(w * w); for (let i = 0; i < G.length; i++) G[i] = ((L.indexOf(EUROPE_T.d[i]) - 31.5) * 4) / 31.5; }
    const x = clamp(u * N, 0, N - 0.001), z = clamp(v * N, 0, N - 0.001), i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, k = j * w + i; return (G[k] * (1 - a) + G[k + 1] * a) * (1 - b) + (G[k + w] * (1 - a) + G[k + w + 1] * a) * b;
  }; })(),
  /* distance d'un point à une ligne brisée, et longueur parcourue jusque-là */
  ligne(P, x, z, n) {
    let best = 1e9, s = 0, bs = 0; for (let q = 1; q < P.length; q++) { const ax = P[q - 1][0] * n, az = P[q - 1][1] * n, dx = P[q][0] * n - ax, dz = P[q][1] * n - az, L = dx * dx + dz * dz || 1e-6, t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez, l = Math.sqrt(L); if (d < best) { best = d; bs = s + l * t; } s += l; }
    return [Math.sqrt(best), bs];
  },
  /* départs : chacun chez soi ; un peuple sans terre connue prend une place libre */
  departs(F, P, n) {
    const T = EUROPE_T.dep, pris = [], reste = Object.keys(T).filter((k) => !(F || []).includes(k) && FACTIONS[k] && !FACTIONS[k].vieux);
    for (let i = 0; i < P; i++) { const f = F && T[F[i]] ? F[i] : reste.shift(); pris.push({ x: Math.round(T[f][0] * n), z: Math.round(T[f][1] * n), ile: f === 'angleterre' }); } return pris;
  },
  sites: (n) => EUROPE_T.sites.map((s) => ({ x: Math.round(s[0] * n) + 0.5, z: Math.round(s[1] * n) + 0.5, ile: !!s[2] })),
  /* hauteur du sol ; near et nearC : distances au camp et au site ancien les plus proches */
  sol(i, j, n, nz, nh, near, nearC) {
    const e = n / EUROPE_T.n, brise = (nz(i / 3.1 + 40, j / 3.1) - 0.5) * 0.7, camp = smooth(8.6, 4.4, near), c = Math.max(EUROPE.cote(i / n, j / n) * e + brise, camp * 2.4 - 0.6, smooth(4.6, 2.2, nearC) * 2.2 - 0.6), plat = Math.min(smooth(8, 14, near), smooth(3, 6, nearC));
    let h = 0.35 + MM.pow(nh(i / 15 + 20, j / 15), 2.2) * 3; if (c > -1) for (const [P, l, H] of EUROPE_T.monts) { const d = EUROPE.ligne(P, i, j, n)[0] / (l * e); if (d < 1.5) h += H * smooth(1.5, 0.1, d) * (0.45 + 0.95 * nz(i / 3.4, j / 3.4 + 9)); }
    h = 0.35 + (h - 0.35) * plat * smooth(0.5, 3.4, c); const mer = EUROPE.fin ? smooth(1.5, -1.3, c) : smooth(0.75, -0.85, c); h = h * (1 - mer) - 1.6 * mer;
    if (EUROPE.fin) { // fleuves continus et sinueux ; tous les vingt pas, un gué où l'eau n'arrive qu'aux chevilles
      if (c > 0.4) { const x = i + (nz(i / 7 + 80, j / 7) - 0.5) * 6, z = j + (nz(i / 7, j / 7 + 80) - 0.5) * 6; for (let q = 0; q < EUROPE_T.fleuves.length; q++) { const [d0, s] = EUROPE.ligne(EUROPE_T.fleuves[q], x, z, n), d = EUROPE_T.larg ? d0 / EUROPE_T.larg[q] : d0; if (d > 2.2) continue; const m = (EUROPE_T.larg && EUROPE_T.larg[q] < 1 ? s + 10 : s) % 20, g = smooth(1.5, 3, Math.min(m, 20 - m)), r = smooth(2, 0.8, d) * smooth(6, 8.5, near) * smooth(2, 4.5, nearC); h = h * (1 - Math.min(1, r * 1.5)) - (0.112 + 0.74 * g) * r; } }
      return h;
    }
    if (c > 1) for (const P of EUROPE_T.fleuves) { const [d, s] = EUROPE.ligne(P, i, j, n); if (d > 2.2) continue; const m = s % 16, gue = Math.min(m, 16 - m), r = smooth(1.9, 0.75, d) * smooth(0.9, 2.1, gue) * smooth(6, 8.5, near) * smooth(2, 4.5, nearC); h = h * (1 - Math.min(1, r * 1.5)) - 0.85 * r; } // un gué toutes les seize cases
    return h;
  },
  /* seuil de forêt : dense au nord, clairsemée sur la Méditerranée et dans la steppe */
  bois(i, j, n) { const u = i / n, v = j / n; return 0.03 - 0.12 * smooth(0.6, 0.85, v) - 0.1 * smooth(0.7, 0.85, u) * smooth(0.28, 0.42, v) + 0.07 * smooth(0.3, 0.1, v); },
};
