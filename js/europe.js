/* European Empire — carte d'Europe : vraies côtes, montagnes, fleuves et un départ par peuple, chez lui. Aucune dépendance à l'affichage.
   Le tracé vient de europe_trace6.js ; les autres servent aux anciennes sauvegardes. La graine ne change que les bois et les gisements. */
'use strict';
// parties v >= 14 : mêmes tracés ; bout dit où finit chaque fleuve (1 : la mer ; 2 + q : le fleuve q, la Saône rejoignant le Rhône ; 0 : hors de la carte, la Volga)
EUROPE_V[5] = { ...EUROPE_V[4], bout: [1, 1, 1, 0, 1, 1, 1, 1, 9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] };
const V_CANAUX = 24; // parties où des canaux relient les fleuves (europe_canaux.js)
let EUROPE_T = EUROPE_V[6]; // tracé en service ; chaque partie sauvegardée garde celui de sa version
const EUROPE = {
  regle(o) { EUROPE_T = EUROPE_V[o.v >= V_CANAUX ? (MAPS[o.map].trace ? 9 : 8) : MAPS[o.map].trace || (o.v >= 15 ? 6 : o.v >= 14 ? 5 : o.v >= 13 ? 4 : o.v >= 11 ? 3 : o.v >= 6 ? 2 : o.v >= 4 ? 1 : 0)]; EUROPE.fin = o.v >= 6; EUROPE.fins = o.v >= 14; },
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
    const T = EUROPE_T.dep, pris = [], reste = Object.keys(T).filter((k) => !(F || []).includes(k) && FACTIONS[k] && !FACTIONS[k].vieux), doubles = [];
    for (let i = 0; i < P; i++) { const f = F && T[F[i]] ? F[i] : reste.shift(); if (F && F.indexOf(f) < i && F.includes(f)) { doubles.push([i, f]); pris.push(null); } else pris.push({ x: Math.round(T[f][0] * n), z: Math.round(T[f][1] * n), ile: f === 'angleterre' }); }
    for (const [i, f] of doubles) pris[i] = EUROPE.voisin(f, pris.filter(Boolean), n); return pris; // en ligne, plusieurs joueurs du même pays
  },
  /* autre départ dans un pays déjà pris : sur la même terre, au plus près de la capitale, loin des côtes, des sites et des autres camps ; une île pleine déborde sur le continent */
  voisin(f, pris, n) {
    const T = EUROPE_T.dep, hx = T[f][0] * n, hz = T[f][1] * n, m = n >> 1, S = EUROPE.sites(n), autres = Object.keys(T).filter((k) => k !== f && FACTIONS[k] && !FACTIONS[k].vieux), large = n > 384, D = large ? [56, 46, 38] : [30, 26, 22];
    const places = (g) => { // tous les emplacements possibles sur la terre où se trouve le pays g
      const vu = new Uint8Array(m * m), q = [Math.floor((T[g][1] * n) / 2) * m + Math.floor((T[g][0] * n) / 2)], C = []; vu[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const i = q[h] % m, j = (q[h] - i) / m, x = i * 2 + 1, z = j * 2 + 1, c = EUROPE.cote(x / n, z / n) * (n / EUROPE_T.n); if (h && c < 1.5) continue; const d = MM.hypot(x - hx, z - hz);
        if (c >= 4 && x > 12 && z > 12 && x < n - 12 && z < n - 12 && S.every((s) => MM.hypot(s.x - x, s.z - z) >= 9)) C.push({ x, z, d, ile: g === 'angleterre', chez: autres.every((k) => MM.hypot(T[k][0] * n - x, T[k][1] * n - z) > d), a: pris.reduce((v, s) => Math.min(v, MM.hypot(s.x - x, s.z - z)), 1e9) });
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, k = v * m + u; if (u >= 0 && v >= 0 && u < m && v < m && !vu[k]) { vu[k] = 1; q.push(k); } } }
      return C;
    };
    const choix = (C, chez) => { for (const e of D) { let b = null; for (const c of C) if (c.a >= e && (c.chez || !chez) && (!b || c.d < b.d)) b = c; if (b) return b; } return null; };
    const C = places(f), b = choix(C, true) || choix(C, false) || choix(places('france'), false) || C.reduce((u, c) => (c.a > u.a ? c : u)); return { x: b.x, z: b.z, ile: b.ile };
  },
  sites: (n) => EUROPE_T.sites.map((s) => ({ x: Math.round(s[0] * n) + 0.5, z: Math.round(s[1] * n) + 0.5, ile: !!s[2] })),
  /* hauteur du sol ; near et nearC : distances au camp et au site ancien les plus proches */
  sol(i, j, n, nz, nh, near, nearC) {
    const e = n / EUROPE_T.n, brise = (nz(i / 3.1 + 40, j / 3.1) - 0.5) * 0.7, camp = smooth(8.6, 4.4, near), c = Math.max(EUROPE.cote(i / n, j / n) * e + brise, camp * 2.4 - 0.6, smooth(4.6, 2.2, nearC) * 2.2 - 0.6), plat = Math.min(smooth(8, 14, near), smooth(3, 6, nearC));
    let h = 0.35 + MM.pow(nh(i / 15 + 20, j / 15), 2.2) * 3; if (c > -1) for (const [P, l, H] of EUROPE_T.monts) { const d = EUROPE.ligne(P, i, j, n)[0] / (l * e); if (d < 1.5) h += H * smooth(1.5, 0.1, d) * (0.45 + 0.95 * nz(i / 3.4, j / 3.4 + 9)); }
    h = 0.35 + (h - 0.35) * plat * smooth(0.5, 3.4, c); const mer = EUROPE.fin ? smooth(1.5, -1.3, c) : smooth(0.75, -0.85, c); h = h * (1 - mer) - 1.6 * mer;
    if (EUROPE.fins) return h; // les fleuves sont creusés ensuite, par lits()
    if (EUROPE.fin) { // fleuves continus et sinueux ; tous les vingt pas, un gué où l'eau n'arrive qu'aux chevilles
      if (c > 0.4) { const x = i + (nz(i / 7 + 80, j / 7) - 0.5) * 6, z = j + (nz(i / 7, j / 7 + 80) - 0.5) * 6; for (let q = 0; q < EUROPE_T.fleuves.length; q++) { const [d0, s] = EUROPE.ligne(EUROPE_T.fleuves[q], x, z, n), d = EUROPE_T.larg ? d0 / EUROPE_T.larg[q] : d0; if (d > 2.2) continue; const m = (EUROPE_T.larg && EUROPE_T.larg[q] < 1 ? s + 10 : s) % 20, g = smooth(1.5, 3, Math.min(m, 20 - m)), r = smooth(2, 0.8, d) * smooth(6, 8.5, near) * smooth(2, 4.5, nearC); h = h * (1 - Math.min(1, r * 1.5)) - (0.112 + 0.74 * g) * r; } }
      return h;
    }
    if (c > 1) for (const P of EUROPE_T.fleuves) { const [d, s] = EUROPE.ligne(P, i, j, n); if (d > 2.2) continue; const m = s % 16, gue = Math.min(m, 16 - m), r = smooth(1.9, 0.75, d) * smooth(0.9, 2.1, gue) * smooth(6, 8.5, near) * smooth(2, 4.5, nearC); h = h * (1 - Math.min(1, r * 1.5)) - 0.85 * r; } // un gué toutes les seize cases
    return h;
  },
  /* parties v >= 14 : fleuves étroits, navigables d'un bout à l'autre et ouverts sur leur mer.
     Le lit suit une file de cases qui se touchent par un côté ; W.fleuve vaut 1 en eau profonde, 2 sur un gué, où passent armées et bateaux. */
  lits(W, nz) {
    const n = W.n, A = W.water, F = (W.fleuve = new Uint8Array(n * n)), w = n + 1, T = EUROPE_T, large = new Uint8Array(n * n), fait = [], ep = T.ep || 1, pas = ep > 1 ? 9 * ep : 13; // ep : sur une carte agrandie, les fleuves s'élargissent d'autant ; pas : écart entre deux gués
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { let ok = 1; for (let b = -1; b <= 1 && ok; b++) for (let a = -1; a <= 1; a++) if (!A[(j + b) * n + i + a]) { ok = 0; break; } large[j * n + i] = ok; }
    const ecarte = (p, c, R, S) => { const dx = p[0] - c.x, dz = p[1] - c.z, d = MM.hypot(dx, dz); if (d >= S || d < 1e-6) return p; const e = (R + (d * (S - R)) / S) / d; return [c.x + dx * e, c.z + dz * e]; };
    const place = (x, z) => { let p = [x - (nz(x / 7 + 80, z / 7) - 0.5) * 6, z - (nz(x / 7, z / 7 + 80) - 0.5) * 6]; for (const c of W.cairns) p = ecarte(p, c, 3.8, 7); for (const s of W.starts) p = ecarte(p, s, 9, 15); return p; };
    const traces = T.fleuves.map((P, q) => { // points serrés, de l'embouchure vers la source
      const L = q < 5 ? P.slice().reverse() : P, R = []; for (let k = 1; k < L.length; k++) { const ax = L[k - 1][0] * n, az = L[k - 1][1] * n, dx = L[k][0] * n - ax, dz = L[k][1] * n - az, m = Math.ceil(MM.hypot(dx, dz) * 2); for (let t = k === 1 ? 0 : 1; t <= m; t++) R.push(place(ax + (dx * t) / m, az + (dz * t) / m)); } return R;
    });
    traces.forEach((R, q) => {
      if (T.bout && T.bout[q]) { // jusqu'au large, ou jusqu'au fleuve qui le reçoit
        const [x, z] = R[0]; let b = null, bd = 1e9; const vu = (px, pz) => { const d = MM.hypot(px - x, pz - z); if (d < bd) { bd = d; b = [px, pz]; } };
        if (T.bout[q] === 1) { for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) if (large[j * n + i]) vu(i + 0.5, j + 0.5); } else for (const p of traces[T.bout[q] - 2]) vu(p[0], p[1]);
        const m = Math.ceil(bd * 2); for (let t = 1; t <= m; t++) R.unshift([x + ((b[0] - x) * t) / m, z + ((b[1] - z) * t) / m]);
      }
      let s = 0, pi = -1, pj = -1; const met = (i, j) => { if (i < 1 || j < 1 || i > n - 2 || j > n - 2) return; const k = j * n + i; if (large[k]) return; const g = s % pas, v = s > 5 && g > 6 && g < 8.2 + ep && !A[k] ? 2 : 1; if (!F[k]) F[k] = v; else if (v === 1 && s < 3) F[k] = 1; };
      for (let k = 0; k < R.length; k++) { const [x, z] = R[k]; if (k) s += MM.hypot(x - R[k - 1][0], z - R[k - 1][1]); const i = Math.floor(x), j = Math.floor(z); if (i === pi && j === pj) continue;
        if (pi >= 0) while (i !== pi || j !== pj) { if (Math.abs(i - pi) >= Math.abs(j - pj)) pi += i > pi ? 1 : -1; else pj += j > pj ? 1 : -1; met(pi, pj); } else met((pi = i), (pj = j)); }
      fait.push(R);
    });
    const ray = Math.ceil(4 * ep);
    // le sol se creuse au plus près du fil de l'eau, et les berges s'adoucissent autour
    const D = new Float32Array(w * w).fill(99); for (const R of fait) for (let k = 1; k < R.length; k++) { const [ax, az] = R[k - 1], dx = R[k][0] - ax, dz = R[k][1] - az, L = dx * dx + dz * dz || 1e-6, ci = Math.round(ax), cj = Math.round(az); for (let j = Math.max(0, cj - ray); j <= Math.min(n, cj + ray); j++) for (let i = Math.max(0, ci - ray); i <= Math.min(n, ci + ray); i++) { const t = clamp(((i - ax) * dx + (j - az) * dz) / L, 0, 1), d = MM.hypot(i - ax - dx * t, j - az - dz * t); if (d < D[j * w + i]) D[j * w + i] = d; } }
    if (ep > 1) { const B = F.slice(); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; if (F[k] || large[k] || (D[j * w + i] + D[j * w + i + 1] + D[j * w + w + i] + D[j * w + w + i + 1]) / 4 > 0.55 * ep) continue; let v = 0; for (const e of [1, -1, n, -n, n + 1, n - 1, 1 - n, -1 - n]) if (B[k + e] && v !== 1) v = B[k + e]; F[k] = v; } }
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = j * w + i, d = D[k] / ep; if (d > 4) continue; let gue = 0; for (let b = -1; b <= 0; b++) for (let a = -1; a <= 0; a++) if (W.inside(i + a, j + b) && F[(j + b) * n + i + a] === 2) gue = 1; const lit = d < 0.72 ? (gue ? -0.24 : -0.62) + d * (gue ? 0.1 : 0.4) : 0.1 + (d - 0.72) * 0.55; if (W.h[k] > lit) W.h[k] = lit; }
    for (let k = 0; k < n * n; k++) if (F[k]) { A[k] = 1; W.solid[k] = F[k] === 1 ? 1 : 0; }
  },
  /* seuil de forêt : dense au nord, clairsemée sur la Méditerranée et dans la steppe */
  bois(i, j, n) { const u = i / n, v = j / n; return 0.03 - 0.12 * smooth(0.6, 0.85, v) - 0.1 * smooth(0.7, 0.85, u) * smooth(0.28, 0.42, v) + 0.07 * smooth(0.3, 0.1, v); },
};
