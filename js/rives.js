/* European Empire — le moulin à eau et toute sa lignée (roue, turbine, centrales) se bâtissent au bord de l'eau : rivière, lac ou mer.
   Un pays sans aucune rive à portée garde le droit de bâtir n'importe où, pour ne jamais être bloqué. Les moulins déjà bâtis restent et se modernisent.
   Actif dans les parties v >= V_RIVE ; une partie solo plus ancienne le reçoit quand on la reprend (o.sr). À charger après petrolier, avant ai. */
'use strict';
const V_RIVE = 40, PORTEE_RIVE = 45, MARE = 16, _rives = new WeakMap(), _eaux = new WeakMap();
{
  const P = Sim.prototype, avant = {}; for (const k of ['canPlace', 'bienPlace', 'acquis', 'makePlayer']) avant[k] = P[k];
  Object.defineProperty(P, 'surRive', { get() { return this.petr && (this.o.v >= V_RIVE || !!this.o.sr); } });
  Object.assign(P, {
    vraieEau() { // rivières, lacs et mer ; une mare de moins de 16 cases ne fait pas tourner un moulin
      const w = this.world, n = w.n; let g = _eaux.get(w); if (g) return g; g = new Uint8Array(n * n); _eaux.set(w, g); const vu = new Uint8Array(n * n), eau = (k) => w.water[k] || (w.fleuve && w.fleuve[k]);
      for (let k = 0; k < n * n; k++) { if (vu[k] || !eau(k)) continue; const q = [k]; vu[k] = 1; for (let h = 0; h < q.length; h++) { const i = q[h] % n, j = (q[h] - i) / n; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const x = i + a, y = j + b, e = y * n + x; if (x >= 0 && y >= 0 && x < n && y < n && !vu[e] && eau(e)) { vu[e] = 1; q.push(e); } } } if (q.length >= MARE) for (const e of q) g[e] = 1; }
      return g;
    },
    presEau(i, j, s, r = this.facile ? 3 : 2) { const w = this.world, n = w.n, E = this.vraieEau(); for (let b = j - r; b < j + s + r; b++) for (let a = i - r; a < i + s + r; a++) if (w.inside(a, b) && E[b * n + a]) return true; return false; },
    bienPlace(t, i, j) { return t === 'roue' && this.surRive ? this.presEau(i, j, BUILDINGS.roue.size) : avant.bienPlace.call(this, t, i, j); },
    makePlayer(f, o) { // calculé une fois, sur la carte neuve : même réponse sur tous les appareils et après une reprise
      const r = avant.makePlayer.call(this, f, o); if (!this.petr) return r; let L = _rives.get(this.world); if (!L) _rives.set(this.world, (L = [])); const w = this.world, n = w.n, d = w.starts[o], s = BUILDINGS.roue.size, Z = w.zones(), zone = w.zoneAt(d.x, d.z + 3), R = PORTEE_RIVE - 15; let q = 0;
      for (let j = Math.max(1, Math.floor(d.z - R)); j < Math.min(n - s - 1, d.z + R) && q < 4; j++) for (let i = Math.max(1, Math.floor(d.x - R)); i < Math.min(n - s - 1, d.x + R); i++) { if (MM.hypot(i + 1.5 - d.x, j + 1.5 - d.z) > R || !this.presEau(i, j, s, 2)) continue; let ok = true, lo = 99, hi = -99; for (let b = 0; b < s && ok; b++) for (let a = 0; a < s; a++) { const k = (j + b) * n + i + a; if (Z[k] !== zone || w.resAt[k] || (w.siteAt && w.siteAt[k]) || (w.fleuve && w.fleuve[k])) { ok = false; break; } const h = w.height(i + a + 0.5, j + b + 0.5); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (ok && hi - lo <= 1.1) q++; }
      L[o] = q >= 4; return r;
    },
    aRive(o) { const L = _rives.get(this.world); return !!L && !!L[o]; }, // ce pays a-t-il une rive où bâtir, à pied et à moins de 30 cases ?
    canPlace(t, o, i, j, vue) { return t === 'roue' && this.surRive && !this._sansEau && !this.presEau(i, j, BUILDINGS.roue.size) && this.aRive(o) ? false : avant.canPlace.call(this, t, o, i, j, vue); },
    rivePres(o, x, z, bon) { // l'emplacement libre au bord de l'eau le plus proche
      const s = BUILDINGS.roue.size, L = [], w = this.world, R = PORTEE_RIVE; for (let j = Math.max(1, Math.floor(z - R)); j < Math.min(w.n - s, z + R); j++) for (let i = Math.max(1, Math.floor(x - R)); i < Math.min(w.n - s, x + R); i++) { const d = MM.hypot(i + s / 2 - x, j + s / 2 - z); if (d <= R && !w.occ[j * w.n + i] && this.presEau(i, j, s)) L.push([d, i, j]); }
      L.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]); for (const [, i, j] of L) if (bon(i, j)) return [i, j]; return null;
    },
    rouePour(o, h, de) { // pour un ordinateur ou une ville de départ : accessible à pied, sans boucher les passages
      const s = BUILDINGS.roue.size, w = this.world; return this.rivePres(o, h.x, h.z, (i, j) => { if (MM.hypot(i + s / 2 - h.x, j + s / 2 - h.z) < 6 || !this.canPlace('roue', o, i, j)) return false; for (let b = j - 1; b <= j + s; b++) for (let a = i - 1; a <= i + s; a++) { const k = b * w.n + a; if (w.inside(a, b) && (w.occ[k] || (w.siteAt && w.siteAt[k]) || (w.resAt[k] && w.res[w.resAt[k]].kind !== 'tree'))) return false; } return w.reachable(de.x, de.z, [i, j, i + s - 1, j + s - 1], 1); });
    },
    acquis(p) { // la ville déjà bâtie d'un départ avancé a toujours son moulin
      const r = avant.acquis.call(this, p), e0 = this.o.era || 0; if (!this.surRive || BUILDINGS.roue.era >= e0 || this.count(p.i, 'roue', false)) return r; const h = [...this.blds.values()].find((b) => b.o === p.i && b.t === 'halle'); if (!h) return r;
      const c = this.rouePour(p.i, h, { x: h.x, z: h.z + h.s / 2 + 0.6 }); if (c) this.addBuilding('roue', p.i, c[0], c[1], true); else { this._sansEau = 1; const b = this.rouePartout(p.i, h); this._sansEau = 0; if (b) this.addBuilding('roue', p.i, b[0], b[1], true); } if (this.cles && e0 >= 6) p.el = this.courant(p.i); return r;
    },
    rouePartout(o, h) { const s = BUILDINGS.roue.size; for (let r = 8; r < 30; r++) for (let a = 0; a < 24; a++) { const i = Math.round(h.x + MM.cos(a * 0.2618) * r - s / 2), j = Math.round(h.z + MM.sin(a * 0.2618) * r - s / 2); if (this.canPlace('roue', o, i, j) && this.world.reachable(h.x, h.z + h.s / 2 + 0.6, [i, j, i + s - 1, j + s - 1], 1)) return [i, j]; } return null; },
  });
}
{ const f = Sim.load; Sim.load = function (...a) { const S = f.apply(this, a); if (S && S.petr && S.o.v < V_RIVE) S.o.sr = 1; return S; }; } // sauvegardes solo
