/* Valombre — carte : relief, eau, gisements, chemins. Aucune dépendance à l'affichage. */
'use strict';
/* Les moteurs de navigateur n'arrondissent pas tous pareil sinus, puissances et distances. En ligne, chaque appareil calcule toute la partie :
   depuis le tracé 3, ces fonctions n'emploient donc que les quatre opérations et la racine carrée, exactes partout. Les anciennes parties gardent Math. */
const EXACT = (() => {
  const P2 = Math.PI / 2, ks = (x) => { const z = x * x; return x * (1 + z * (-1 / 6 + z * (1 / 120 + z * (-1 / 5040 + z * (1 / 362880 + z * (-1 / 39916800 + z / 6227020800)))))); }, kc = (x) => { const z = x * x; return 1 + z * (-0.5 + z * (1 / 24 + z * (-1 / 720 + z * (1 / 40320 + z * (-1 / 3628800 + z * (1 / 479001600 - z / 87178291200)))))); };
  const tour = (x, d) => { const q = Math.round(x / P2), r = x - q * P2, k = (((q + d) % 4) + 4) % 4; return k === 0 ? ks(r) : k === 1 ? kc(r) : k === 2 ? -ks(r) : -kc(r); };
  const at = (x) => { let k = 0; while (x > 0.1) { x = x / (1 + Math.sqrt(1 + x * x)); k++; } const z = x * x; let s = 0; for (let i = 9; i >= 0; i--) s = 1 / (2 * i + 1) - z * s; s *= x; while (k--) s *= 2; return s; };
  const ln = (x) => { let k = 0; while (x > 1.5) { x /= 2; k++; } while (x < 0.75) { x *= 2; k--; } const y = (x - 1) / (x + 1), z = y * y; let s = 0; for (let i = 17; i >= 0; i--) s = 1 / (2 * i + 1) + z * s; return 2 * y * s + k * 0.6931471805599453; }, ex = (x) => { const k = Math.round(x / 0.6931471805599453); x -= k * 0.6931471805599453; let s = 1; for (let i = 18; i > 0; i--) s = 1 + (x * s) / i; for (let i = 0; i < Math.abs(k); i++) s = k > 0 ? s * 2 : s / 2; return s; };
  return {
    hypot: (a, b) => Math.sqrt(a * a + b * b), sin: (x) => tour(x, 0), cos: (x) => tour(x, 1),
    atan2: (y, x) => { if (!x && !y) return 0; const a = Math.abs(x), b = Math.abs(y), t = a > b ? at(b / a) : P2 - at(a / b), u = x < 0 ? Math.PI - t : t; return y < 0 ? -u : u; },
    pow: (b, e) => { if (!(b > 0)) return e ? 0 : 1; const n = Math.floor(e), f = e - n; let r = 1; for (let i = 0; i < Math.abs(n); i++) r *= b; if (n < 0) r = 1 / r; return f ? r * ex(f * ln(b)) : r; },
  };
})();
let MM = Math; // calcul en vigueur, choisi par la partie en cours
class Rng {
  constructor(s) { this.s = s >>> 0 || 1; }
  next() { let t = (this.s = (this.s + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  pick(a) { return a[Math.floor(this.next() * a.length)]; }
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

function makeNoise(rng) {
  const S = 64, g = new Float32Array(S * S);
  for (let i = 0; i < g.length; i++) g[i] = rng.next();
  const at = (x, y) => g[((y % S + S) % S) * S + ((x % S + S) % S)];
  const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  return (x, y) => n2(x, y) * 0.55 + n2(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + n2(x * 4.3 + 1, y * 4.3 + 9) * 0.15;
}

class World {
  constructor(o) { // o : {n, map, seed, players, v} ; v : version du tracé, absente des parties d'avant le 28/12/2026, qui doivent retrouver leur carte à l'identique
    this.o = o; MM = o.v >= 3 ? EXACT : Math; if (MAPS[o.map].europe) EUROPE.regle(o);
    if (MAPS[o.map].europe) { this.generate(o, o.seed); for (const ile of [false, true]) this.relie(this.starts.concat(this.cairns).filter((t) => !!t.ile === ile), true); if (o.v >= 5 && this.gisements) this.gisements(); return; } // les îles restent des îles
    for (let tries = 0; ; tries++) { this.generate(o, o.seed + tries * 7919); if (this.connected()) break; if (o.v && tries > 0) { this.relie(); if (this.connected()) break; } if (tries > 12) break; } if (o.v >= 5 && this.gisements) this.gisements();
  }
  generate(o, seed) {
    this.zdirty = true;
    const M = MAPS[o.map], n = this.n = o.vue || Math.max(o.n, (M.europe && !(o.v >= 6) ? (o.v >= 4 ? 208 : 120) : M.large || M.min) || 0), rng = new Rng(seed);
    const nz = makeNoise(rng), nf = makeNoise(rng), nh = makeNoise(rng);
    this.h = new Float32Array((n + 1) * (n + 1));
    this.water = new Uint8Array(n * n); this.solid = new Uint8Array(n * n); // relief infranchissable + gisements
    this.occ = new Int32Array(n * n); this.wall = new Uint8Array(n * n); // 0 libre, 1 bâti, 2 porte
    this.resAt = new Int32Array(n * n); this.res = [null];
    const c = n / 2, P = o.players, a0 = rng.range(0, 6.28);
    this.starts = [];
    for (let i = 0; i < P; i++) { const a = a0 + (i * 2 * Math.PI) / P, r = n * 0.355; this.starts.push({ x: Math.round(c + MM.cos(a) * r), z: Math.round(c + MM.sin(a) * r) }); }
    this.cairns = [];
    const entre = P > 4 || (o.v && P === 3 && M.baie), nc = M.baie && P === 2 ? 2 : P === 2 || (entre && P === 3) ? 3 : 4, pas = 2 * Math.PI / P; // entre : chaque site ancien se place entre deux cités
    for (let i = 0; i < nc; i++) {
      const a = entre ? a0 + pas * (Math.floor((i * P) / nc) + 0.5) : a0 + (P === 2 ? Math.PI / 2 : Math.PI / P) + (i * 2 * Math.PI) / (P === 2 ? 2 : nc), r = M.baie ? n * (P === 2 ? 0.37 : 0.42) : P === 2 && i === 2 ? 0 : n * (P === 2 ? 0.27 : 0.2);
      this.cairns.push({ x: Math.round(c + MM.cos(a) * r) + 0.5, z: Math.round(c + MM.sin(a) * r) + 0.5 });
    }
    if (M.europe) { this.starts = EUROPE.departs(o.factions, P, n); this.cairns = EUROPE.sites(n); }
    if (M.essai) { this.starts = ESSAI.camps(n); this.cairns = ESSAI.colline(n); }
    const near = (x, z) => { let d = 99; for (const s of this.starts) d = Math.min(d, MM.hypot(x - s.x, z - s.z)); return d; };
    const nearC = (x, z) => { let d = 99; for (const s of this.cairns) d = Math.min(d, MM.hypot(x - s.x, z - s.z)); return d; };
    // rivière sinueuse coupant la carte entre les camps, avec des gués
    const riv = M.river ? { a: P > 4 ? a0 + pas * (Math.floor(P / 4) + 0.5) : a0 + Math.PI / 2, ph: rng.range(0, 6), g: [-0.27, 0.02, 0.3].map((v) => v * n + rng.range(-3, 3)) } : null;
    const river = (x, z) => { if (!riv) return 0; const X = x - c, Z = z - c, u = X * MM.cos(riv.a) + Z * MM.sin(riv.a), v = -X * MM.sin(riv.a) + Z * MM.cos(riv.a) + MM.sin(u / 8.5 + riv.ph) * 3.6 + MM.sin(u / 4 + riv.ph) * 0.9 + (P === 3 ? 3 : 0), ford = Math.min(...riv.g.map((g) => Math.abs(u - g))); return smooth(3.5, 1.7, Math.abs(v)) * (0.24 + 0.76 * smooth(1.6, 3.6, ford)); };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      if (M.europe) { this.h[j * (n + 1) + i] = EUROPE.sol(i, j, n, nz, nh, near(i, j), nearC(i, j)); continue; }
      if (M.essai) { this.h[j * (n + 1) + i] = ESSAI.sol(i, j, n, nz); continue; }
      const w = nz(i / 13, j / 13), hill = MM.pow(nh(i / 15 + 20, j / 15), 2.2) * 5.2 * M.hills;
      let h = 0.35 + hill;
      const free = Math.min(smooth(9, 15, near(i, j)), smooth(3, 6, nearC(i, j)));
      const lake = smooth(M.water + 0.14, M.water + 0.03, w) * free;
      h = h * (0.35 + 0.65 * free) * (1 - lake) - lake * 1.5;
      const rv = river(i, j) * smooth(6, 9, near(i, j)) * smooth(2, 4.5, nearC(i, j)); if (rv > 0) h = h * (1 - Math.min(1, rv * 1.6)) + rv * (rv < 0.3 ? 0.1 : -1.35);
      if (M.ile || M.cote) { const X = i - c, Z = j - c, b = MM.sin(i / 5.3 + a0) * 1.3 + MM.sin(j / 4.1) * 1.3, e = M.ile ? n * 0.49 - Math.max(MM.hypot(X, Z), Math.max(Math.abs(X), Math.abs(Z)) * 1.02) : n * 0.38 - (X * MM.cos(a0 + Math.PI / P) + Z * MM.sin(a0 + Math.PI / P)), s = smooth(4.5, -1.5, e + b) * smooth(4.5, 7.5, near(i, j)) * smooth(2.5, 4.5, nearC(i, j)); h = h * (1 - s) - 1.6 * s; }
      if (M.baie) { const r = MM.hypot(i - c, j - c) + MM.sin(MM.atan2(j - c, i - c) * 5 + a0) * 1.6 + MM.sin(i / 4.7) * 0.9 + MM.sin(j / 5.9) * 0.9, s = smooth(n * 0.225, n * 0.225 - 6, r) * smooth(8.5, 11.5, near(i, j)) * smooth(2.5, 4.5, nearC(i, j)); h = h * (1 - s) - 1.6 * s; }
      this.h[j * (n + 1) + i] = h;
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (this.height(i + 0.5, j + 0.5) < -0.12) { this.water[j * n + i] = 1; this.solid[j * n + i] = 1; }
    this.fleuve = null; if (M.europe && EUROPE.fins) EUROPE.lits(this, nz); const gue = this.fleuve || this.solid;
    const free = (i, j) => i > 0 && j > 0 && i < n - 1 && j < n - 1 && !this.solid[j * n + i] && !gue[j * n + i];
    const cluster = (kind, x, z, count, spread) => {
      let k = 0, t = 0; const cells = [[Math.round(x), Math.round(z)]];
      while (k < count && t++ < 300) {
        const b = rng.pick(cells), i = b[0] + (t === 1 ? 0 : rng.int(-1, 1)), j = b[1] + (t === 1 ? 0 : rng.int(-1, 1));
        if (MM.hypot(i - x, j - z) > spread || !free(i, j)) { if (t % 20 === 0) cells.push([Math.round(x) + rng.int(-2, 2), Math.round(z) + rng.int(-2, 2)]); continue; }
        this.addRes(kind, i, j); cells.push([i, j]); k++;
      }
      return k;
    };
    this.starts.forEach((s) => {
      const base = rng.range(0, 6.28), at = (a, d) => [s.x + MM.cos(base + a) * d, s.z + MM.sin(base + a) * d],
        pres = (kind, a, d, count, spread) => { for (let q = 0; q < 9; q++) if (cluster(kind, ...at(a + (q & 1 ? 1 : -1) * Math.ceil(q / 2) * 0.7, d), count, spread) > count / 2 || !o.v) break; }; // gisement noyé ou bouché : on en cherche un autre autour du camp
      pres('berry', 0, 7, 6, 2.6); pres('gold', 1.25, 8.5, 5, 2.4); pres('stone', 2.5, 9, 4, 2.2);
      pres('tree', 3.6, 9.5, 26, 4.2); pres('tree', 5.0, 10, 22, 4);
      const d = at(0.65, 12); for (let k = 0; k < 4; k++) this.addRes('deer', clamp(d[0] + rng.range(-1.5, 1.5), 2, n - 3), clamp(d[1] + rng.range(-1.5, 1.5), 2, n - 3), true);
      cluster('gold', ...at(1.9, 17), 5, 2.6); cluster('stone', ...at(4.3, 18), 4, 2.4);
    });
    const spots = Math.round((n * n) / (M.europe ? 700 : 1500));
    for (let k = 0; k < spots * 3; k++) {
      const x = rng.int(5, n - 6), z = rng.int(5, n - 6);
      if (near(x, z) < 19 || nearC(x, z) < 5 || !free(x, z)) continue;
      cluster(['gold', 'stone', 'berry'][k % 3], x, z, k % 3 === 2 ? 5 : 4, 2.4);
      if (k % 4 === 0) for (let q = 0; q < 3; q++) this.addRes('deer', clamp(x + 5 + rng.range(-2, 2), 2, n - 3), z + rng.range(-1, 1), true);
    }
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      if (!free(i, j) || near(i, j) < 11.5 || nearC(i, j) < 4.5) continue;
      const f = nf(i / 9, j / 9), edge = Math.min(i, j, n - 1 - i, n - 1 - j) < 3 ? 0.13 : 0;
      if (f + edge + (M.europe ? EUROPE.bois(i, j, n) : 0) > 1 - M.forest + 0.06 && rng.next() < 0.86) this.addRes('tree', i, j); else if (rng.next() < 0.012) this.addRes('tree', i, j);
    }
    this.eaux(seed);
  }
  addRes(kind, i, j, mobile) {
    const r = { id: this.res.length, kind, x: mobile ? i : i + 0.5, z: mobile ? j : j + 0.5, amt: RESNODES[kind].amt * (this.o.r && this.o.r.gis || 1) };
    if (mobile) { if (this.solid[Math.floor(j) * this.n + Math.floor(i)]) return; r.hx = r.x; r.hz = r.z; } else { const k = j * this.n + i; if (this.resAt[k]) return; this.resAt[k] = r.id; this.solid[k] = 1; }
    this.res.push(r); return r;
  }
  removeRes(r) { r.amt = 0; const k = Math.floor(r.z) * this.n + Math.floor(r.x); if (this.resAt[k] === r.id) { this.resAt[k] = 0; if (!this.water[k]) this.solid[k] = 0; this.zdirty = true; } }
  height(x, z) {
    const n = this.n; x = clamp(x, 0, n - 0.001); z = clamp(z, 0, n - 0.001);
    const i = x | 0, j = z | 0, u = x - i, v = z - j, w = n + 1, h = this.h, k = j * w + i;
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + w] * (1 - u) + h[k + w + 1] * u) * v;
  }
  inside(i, j) { return i >= 0 && j >= 0 && i < this.n && j < this.n; }
  relie(L = this.starts.concat(this.cairns), tout = false) { // tout : ouvre aussi un passage dans les gisements
    // perce des sentiers dans la forêt vers les camps et les sites isolés
    const n = this.n, but = L.map((t) => Math.floor(t.z) * n + Math.floor(t.x)), arbre = (k) => this.resAt[k] && (tout || this.res[this.resAt[k]].kind === 'tree');
    for (const b of but.slice(1)) {
      const D = new Float64Array(n * n).fill(1e9), par = new Int32Array(n * n).fill(-1), F = [[b]]; D[b] = 0; // files par coût entier : libre 1, arbre 4
      for (let c = 0; c < F.length && D[but[0]] > c; c++) for (const k of F[c] || []) {
        if (D[k] < c) continue; const i = k % n, j = (k / n) | 0;
        for (const [x, z] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { if (x < 1 || z < 1 || x > n - 2 || z > n - 2) continue; const m = z * n + x, t = arbre(m); if (this.solid[m] && !t) continue; const w = c + (t ? 4 : 1); if (w < D[m]) { D[m] = w; par[m] = k; (F[w] = F[w] || []).push(m); } }
      }
      for (let k = but[0]; k !== b && k >= 0; k = par[k]) for (const e of [0, 1, -1, n, -n]) if (arbre(k + e)) this.removeRes(this.res[this.resAt[k + e]]);
    }
  }
  connected() {
    const n = this.n, seen = new Uint8Array(n * n), s = this.starts[0], q = [s.z * n + s.x]; seen[q[0]] = 1;
    while (q.length) { const k = q.pop(), i = k % n; for (const d of [1, -1, n, -n]) { const m = k + d; if (m < 0 || m >= n * n || seen[m] || this.solid[m]) continue; if ((d === 1 && i === n - 1) || (d === -1 && i === 0)) continue; seen[m] = 1; q.push(m); } }
    return this.starts.concat(this.cairns).every((t) => seen[Math.floor(t.z) * n + Math.floor(t.x)]);
  }
  /* zones reliées entre elles, recalculées quand le terrain change : évite de chercher des chemins impossibles */
  zones() {
    if (!this.zdirty && this.zone) return this.zone; const n = this.n, N = n * n, z = this.zone || (this.zone = new Int32Array(N)), q = World.scratch(n).heapK; z.fill(0); let c = 0; this.zdirty = false;
    for (let s = 0; s < N; s++) { if (z[s] || this.solid[s] || this.wall[s] === 1) continue; c++; let len = 0; q[len++] = s; z[s] = c; while (len) { const k = q[--len], i = k % n; for (let d = 0; d < 4; d++) { if ((d === 0 && i === n - 1) || (d === 1 && i === 0)) continue; const m = k + DX[d] + DZ[d] * n; if (m < 0 || m >= N || z[m] || this.solid[m] || this.wall[m] === 1) continue; z[m] = c; q[len++] = m; } } }
    return z;
  }
  zoneAt(x, z) { const Z = this.zones(), n = this.n, i = clamp(Math.floor(x), 0, n - 1), j = clamp(Math.floor(z), 0, n - 1); let v = Z[j * n + i]; for (let d = 0; d < 8 && !v; d++) if (this.inside(i + DX[d], j + DZ[d])) v = Z[(j + DZ[d]) * n + i + DX[d]]; return v; }
  reachable(x, z, rect, reach) { const Z = this.zones(), n = this.n, v = this.zoneAt(x, z); for (let j = Math.max(0, rect[1] - reach); j <= Math.min(n - 1, rect[3] + reach); j++) for (let i = Math.max(0, rect[0] - reach); i <= Math.min(n - 1, rect[2] + reach); i++) if (Z[j * n + i] === v) return true; return false; }
  /* pass : 0 bloqué, 1 libre, 2 mur à enfoncer (si breach) */
  pass(k, owner, own) { if (this.solid[k]) return 0; const w = this.wall[k]; if (!w) return 1; if (w === 2 && own(this.occ[k], owner)) return 1; return 0; }
  /* A* vers un rectangle [x0,z0,x1,z1] (en cases), atteint à une case près. Retourne une liste de points ; .ok indique si le but est atteint. */
  path(sx, sz, rect, reach, owner, own, breach, mer, max = 1e9) { // mer : route d'un navire
    const lim = mer === 2 ? n0(this.n) : mer || this.reachable(sx, sz, rect, reach) ? (this.n > 256 ? Math.floor(n0(this.n) / 7) : 9000) : breach ? 5000 : 500, borne = Math.min(lim, max), pass = mer ? (m) => this.nav[m] && !this.wall[m] : (m) => this.pass(m, owner, own); // avant tout : zones() emprunte la même mémoire de travail
    const n = this.n, S = World.scratch(n), st = ++S.stamp;
    const si = clamp(Math.floor(sx), 0, n - 1), sj = clamp(Math.floor(sz), 0, n - 1);
    const [x0, z0, x1, z1] = rect;
    const H = (i, j) => { const dx = Math.max(x0 - i, 0, i - x1), dz = Math.max(z0 - j, 0, j - z1); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const { g, from, mark, closed, heapK, heapF } = S, wall = this.wall, solid = mer ? S.rien : this.solid; let len = 0; if (mer) for (let k = 0; k < solid.length; k++) solid[k] = this.nav[k] ? 0 : 1;
    const push = (k, f) => { let c = len++; while (c > 0) { const p = (c - 1) >> 1; if (heapF[p] <= f) break; heapF[c] = heapF[p]; heapK[c] = heapK[p]; c = p; } heapF[c] = f; heapK[c] = k; };
    const pop = () => { const r = heapK[0]; len--; const f = heapF[len], k = heapK[len]; let c = 0; for (;;) { let m = 2 * c + 1; if (m >= len) break; if (m + 1 < len && heapF[m + 1] < heapF[m]) m++; if (heapF[m] >= f) break; heapF[c] = heapF[m]; heapK[c] = heapK[m]; c = m; } heapF[c] = f; heapK[c] = k; return r; };
    const start = sj * n + si; g[start] = 0; mark[start] = st; from[start] = -1; push(start, H(si, sj));
    let best = start, bestH = H(si, sj), it = 0, ok = false;
    while (len > 0 && it++ < borne) {
      const k = pop(); if (closed[k] === st) continue; closed[k] = st;
      const i = k % n, j = (k / n) | 0, h = H(i, j), gk = g[k];
      if (h < bestH) { bestH = h; best = k; }
      if (Math.max(Math.max(x0 - i, 0, i - x1), Math.max(z0 - j, 0, j - z1)) <= reach) { best = k; ok = true; break; }
      for (let d = 0; d < 8; d++) {
        const di = DX[d], dj = DZ[d], a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= n || b >= n) continue;
        const m = b * n + a; if (closed[m] === st) continue;
        let cost = d < 4 ? 1 : 1.414, c = 0;
        if (solid[m] || (wall[m] && !pass(m))) { if (breach && this.wall[m] && !this.solid[m] && d < 4 && this.breakable(this.occ[m], owner)) cost += 14; else continue; }
        else if (d >= 4 && (solid[c = j * n + a] || (wall[c] && !pass(c)) || solid[c = b * n + i] || (wall[c] && !pass(c)))) continue;
        const ng = gk + cost; if (mark[m] === st && g[m] <= ng) continue;
        mark[m] = st; g[m] = ng; from[m] = k; push(m, ng + H(a, b) * 1.15);
      }
    }
    const cells = []; for (let k = best; k !== -1; k = from[k]) cells.push(k); cells.reverse();
    const pts = cells.map((k) => [(k % n) + 0.5, ((k / n) | 0) + 0.5]);
    const out = []; let cur = [sx, sz], a = 0;
    while (a < pts.length - 1) { let b = Math.min(pts.length - 1, a + 14); while (b > a + 1 && !this.clear(cur, pts[b], owner, own, mer)) b--; out.push(pts[b]); cur = pts[b]; a = b; }
    out.ok = ok; this.effort = (this.effort || 0) + it; return out;
  }
  clear(a, b, owner, own, mer) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = MM.hypot(dx, dz) || 1, ox = (-dz / L) * 0.32, oz = (dx / L) * 0.32, s = Math.ceil(L / 0.3), n = this.n;
    for (let q = 0; q <= s; q++) { const x = a[0] + (dx * q) / s, z = a[1] + (dz * q) / s; for (const e of [-1, 1]) { const i = Math.floor(x + ox * e), j = Math.floor(z + oz * e); if (!this.inside(i, j) || !(mer ? this.nav[j * n + i] && !this.wall[j * n + i] : this.pass(j * n + i, owner, own))) return false; } }
    return true;
  }
  static scratch(n) { const N = n * n; if (!World._s || World._s.N !== N) World._s = { N, stamp: 0, g: new Float32Array(N), from: new Int32Array(N), mark: new Int32Array(N), closed: new Int32Array(N), heapK: new Int32Array(N * 8), heapF: new Float32Array(N * 8), rien: new Uint8Array(N) }; return World._s; }
}
const n0 = (n) => n * n; // navires des parties v >= 9 : la mer entière s'il le faut, car la route existe ; les anciennes s'arrêtaient à 9000 cases
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
