/* European Empire — pétrole facile à trouver. Un gisement est assuré près de chaque centre (joueurs et ordinateurs), connu dès l'ère industrielle.
   Prospecter ne demande plus de zone : un villageois part au gisement caché le plus proche et le trouve toujours ; s'il n'y en a plus, le sous-sol en révèle un nouveau près du centre.
   Actif dans les parties v >= V_FACILE ; une partie solo plus ancienne le reçoit quand on la reprend (o.sg). À charger après petrolier et rives, avant ai. */
'use strict';
const V_FACILE = 41, PRES_CENTRE = 20, PAYS_PETROLE = 32, GIS_MAX = 6; const V_MERF = 42, MER_MAX = 4, V_SURE = 44, LIBRES_MAX = 8, LIBRES_TERRE = 5, BASSIN = 38, RADE = 16;
const V_JUSTE = 49; // v >= V_JUSTE (o.sju) : chaque pays et chaque mer ont une réserve limitée, annoncée ; les recherches et un nouveau centre l'agrandissent
 // v >= V_SURE (o.sl) : chaque prospection trouve, sauf si trop de gisements libres attendent déjà
  let _aReprendre = null; // GIS_MAX : gisements de pétrole à terre qu'un pays peut révéler autour de lui
{
  const P = Sim.prototype, avant = {}; for (const k of ['tickCles', 'sonde', 'prospecte', 'save', 'updateVis', 'acquis', 'cherche', 'aDuLarge', 'versPlateforme', 'monteMer', 'plateformeOk', 'monterPlateformes']) avant[k] = P[k];
  Object.defineProperty(P, 'facile', { get() { return this.petr && (this.o.v >= V_FACILE || !!this.o.sg); } });
  Object.defineProperty(P, 'sure', { get() { return this.facile && (this.o.v >= V_SURE || !!this.o.sl); } });
  Object.defineProperty(P, 'mesure', { get() { return this.sure && (this.o.v >= V_JUSTE || !!this.o.sju); } });
  Object.defineProperty(P, 'merFacile', { get() { return this.facile && this.large && (this.o.v >= V_MERF || !!this.o.sh); } });
  Object.assign(P, {
    /* ---- pétroliers : droit au gisement caché le plus proche ; quand la mer n'en cache plus, elle en révèle un nouveau (v >= V_MERF, o.sh) ---- */
    aDuLarge() { return avant.aDuLarge.call(this) || (this.merFacile && this.world.nzones() && this.world.ntaille.some((t, z) => z > 0 && t >= (this.sure ? BASSIN : 180))); },
    /* ---- réserves : ce qu'on peut trouver en tout ; un gisement pris par un rival ne compte pas ---- */
    reserveTerre(o) { const t = this.players[o].tech; return 4 + (t.prospection === 2 ? 1 : 0) + (t.sismique === 2 ? 1 : 0) + 2 * Math.max(0, this.centres(o).length - 1); },
    reserveMer(o, zone) { return Math.max(3, Math.min(6, Math.floor(this.world.ntaille[zone] / 60))) + (this.players[o].tech.imagerie === 2 ? 2 : 0); },
    trouvesTerre(o) { return this.petroleDe(o).filter((s) => this.connu(s, o) && this.aMoi(s, o)).length; },
    trouvesMer(o, zone) { return this.enMer(o, zone).filter((s) => this.connu(s, o) && this.aMoi(s, o)).length; },
    resteMer(o, zone, pris = 0) { return this.mesure ? this.trouvesMer(o, zone) + pris < this.reserveMer(o, zone) : this.libresMer(o, zone) + pris < LIBRES_MAX; },
    enMer(o, zone) { return this.world.sites.filter((s) => s.mer && this.world.nzoneAt(s.x, s.z) === zone); },
    libresMer(o, zone) { const L = this.ports(o, zone); return this.enMer(o, zone).filter((s) => this.connu(s, o) && !this.world.occ[s.j * this.n + s.i] && (!L.length || L.some((b) => MM.hypot(b.x - s.x, b.z - s.z) < 50))).length; }, // seuls ceux proches d'un port comptent
    zoneDe(u) { const w = this.world, z = w.nzoneAt(u.x, u.z); if (z || !this.sure) return z; const c = w.versEau(u.x, u.z, 0, 8); return c ? w.nzoneAt(c[0], c[1]) : 0; }, // sous un pont ou tout contre la rive
    fondSur(u, neuf) { // le gisement caché le plus proche ; s'il est loin ou s'il n'y en a plus, un nouveau tout près ; chaque navire a le sien
      const w = this.world, n = w.n, zone = this.zoneDe(u), pris = []; if (!zone) return null; for (const q of this.units.values()) if (q !== u && q.o === u.o && q.ord.k === 'prospecte' && q.ord.auto) pris.push(q.ord.auto); let b = null, bd = 1e9; if (this.mesure && !this.resteMer(u.o, zone, pris.length)) return null;
      for (const s of this.enMer(u.o, zone)) { if (this.connu(s, u.o) || w.occ[s.j * n + s.i] || pris.some((q) => q[0] === s.i && q[1] === s.j)) continue; const d = MM.hypot(s.x - u.x, s.z - u.z); if (d < bd) { bd = d; b = [s.i, s.j, s.n]; } } if (b && bd < 45) return b;
      const L = this.libresMer(u.o, zone); if (this.resteMer(u.o, zone, pris.length) && w.ntaille[zone] >= BASSIN && (neuf || !L)) { const c = this.placeSure(u, zone, pris); if (c) return [c[0], c[1], -1]; } return neuf ? b : null;
    },
    placeSure(u, zone, pris, loin) { // de plus en plus serré, d'abord près du port, puis n'importe où dans cette mer
      const w = this.world, n = w.n, Z = w.nzones(), F = w.fleuve; let c = u, bd = 1e9; if (!loin) for (const b of this.ports(u.o, zone)) { const d = MM.hypot(b.x - u.x, b.z - u.z); if (d < bd) { bd = d; c = b; } } const X = loin ? this.rades(u.o) : [];
      const libre = (i, j, m, e) => { for (let b = -m; b < 3 + m; b++) for (let a = -m; a < 3 + m; a++) { const k = (j + b) * n + i + a; if (Z[k] !== zone || w.occ[k] || (F && F[k] && m) || (a >= 0 && a < 3 && b >= 0 && b < 3 && (w.resAt[k] || w.siteAt[k]))) return false; } for (const s of w.sites) if (MM.hypot(s.x - i - 1.5, s.z - j - 1.5) < e) return false; for (const q of pris) if (MM.hypot(q[0] - i, q[1] - j) < e) return false; for (const b of this.ports(u.o, zone, false)) if (MM.hypot(b.x - i - 1.5, b.z - j - 1.5) < 5) return false; for (const b of X) if (MM.hypot(b.x - i, b.z - j) < RADE) return false; return true; };
      for (const [m, e, R] of [[2, 9, 45], [1, 6, 45], [1, 5, 1e9], [0, 4.5, 1e9]]) { let best = null, bs = 1e9; const i0 = Math.max(3, Math.floor(c.x - Math.min(R, n))), i1 = Math.min(n - 6, c.x + Math.min(R, n)), j0 = Math.max(3, Math.floor(c.z - Math.min(R, n))), j1 = Math.min(n - 6, c.z + Math.min(R, n)); for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { if (Z[j * n + i] !== zone) continue; const d = MM.hypot(i + 1.5 - c.x, j + 1.5 - c.z), v = Math.abs(d - 14); if (d > R || v >= bs || !libre(i, j, m, e)) continue; bs = v; best = [i, j]; } if (best) return best; } return null;
    },
    /* ---- exploration continue (ord.tour) : un seul clic, puis le navire parcourt la mer et enchaîne les recherches jusqu'à un autre ordre ---- */
    rades(o) { return [...this.blds.values()].filter((b) => b.o !== o && this.foe(b.o, o) && (b.t === 'port' || BUILDINGS[b.t].atk)); }, // eaux gardées par un ennemi : on n'y va pas
    plafondMer(zone) { return Math.max(LIBRES_MAX, Math.min(24, Math.floor(this.world.ntaille[zone] / 70))); },
    explore(u) { // [i, j, 1 si c'est une simple ronde] : un gisement caché, un nouveau plus loin, sinon un coin de mer pas vu depuis longtemps
      const w = this.world, n = w.n, zone = this.zoneDe(u), pris = [], X = this.rades(u.o), aBon = (x, z) => !X.some((b) => MM.hypot(b.x - x, b.z - z) < RADE); if (!zone || w.ntaille[zone] < BASSIN) return null; const F = (this.players[u.o].fonds || []).slice(-24);
      for (const q of this.units.values()) if (q !== u && q.o === u.o && q.ord.k === 'prospecte' && q.t === 'navpetrole') { if (q.ord.auto) pris.push(q.ord.auto); F.push([q.ord.x, q.ord.z]); }
      const T = this.enMer(u.o, zone), L = T.filter((s) => this.connu(s, u.o) && !w.occ[s.j * n + s.i]).length; let b = null, bd = 1e9;
      if (this.mesure && !this.resteMer(u.o, zone)) return null; // tout est trouvé : l'exploration est finie
      if (this.mesure ? this.resteMer(u.o, zone, pris.length) : L + pris.length < this.plafondMer(zone)) { for (const s of T) { if (this.connu(s, u.o) || w.occ[s.j * n + s.i] || pris.some((q) => q[0] === s.i && q[1] === s.j) || !aBon(s.x, s.z)) continue; const d = MM.hypot(s.x - u.x, s.z - u.z); if (d < bd) { bd = d; b = [s.i, s.j, 0]; } } if (b && bd < 45) return b; const c = this.placeSure(u, zone, pris, 1); if (c) return [c[0], c[1], 0]; if (b) return b; if (this.mesure && !pris.length) return null; }
      const Z = w.nzones(), pas = Math.max(3, Math.round(n / 40)); for (const R of [24, 16, 10, 6, 0]) { b = null; bd = 1e9; for (let j = pas; j < n - 2; j += pas) for (let i = pas; i < n - 2; i += pas) { if (Z[j * n + i] !== zone || w.occ[j * n + i]) continue; const d = MM.hypot(i + 0.5 - u.x, j + 0.5 - u.z); if (d < 4 || d >= bd || F.some((f) => MM.hypot(f[0] - i, f[1] - j) < R) || !aBon(i, j)) continue; bd = d; b = [i, j, 1]; } if (b) return b; } return null;
    },
    plateformeOk(o, i, j) { // un navire de passage ne bloque plus le chantier : il s'écarte
      if (!this.sure || !this.offMer) return avant.plateformeOk.call(this, o, i, j); const w = this.world, s = w.siteEn(i, j); if (!s || !s.mer || s.i !== i || s.j !== j || !this.connu(s, o)) return false; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (w.occ[(j + b) * w.n + i + a]) return false; return true;
    },
    monterPlateformes(o, cells, us) {
      const N = avant.monterPlateformes.call(this, o, cells, us); if (!this.sure || !N) return N; const w = this.world, Z = w.nzones();
      for (const c of cells) { if (!Array.isArray(c)) continue; const [i, j] = c, b = this.blds.get(w.occ[j * w.n + i]); if (!b || b.t !== 'plateforme') continue; const zone = w.nzoneAt(us[0].x, us[0].z); for (const u of this.units.values()) if (estNavire(u) && u.x > i - 0.7 && u.x < i + 3.7 && u.z > j - 0.7 && u.z < j + 3.7) { const q = w.proche(u.x, u.z, 8, (k) => Z[k] === zone && (k % w.n < i - 1 || k % w.n > i + 3 || ((k / w.n) | 0) < j - 1 || ((k / w.n) | 0) > j + 3)); if (q) { u.x = u.px = q[0]; u.z = u.pz = q[1]; u.path = null; } } } return N;
    },
    versPlateforme(u, b) { const t = u.ord.tour; avant.versPlateforme.call(this, u, b); if (t && u.ord.k === 'monte') u.ord.tour = 1; },
    monteMer(u, o, st) { this._tour = o.tour || 0; avant.monteMer.call(this, u, o, st); this._tour = 0; if (o.tour && u.ord !== o && u.ord.k === 'idle') this.cherche(u, 0, 1); }, // la plateforme montée, il repart
    peutChercher(o, zone) { if (this.sure) return zone > 0 && this.world.ntaille[zone] >= BASSIN && this.resteMer(o, zone); return this.resteAuLarge(o, zone) || (this.merFacile && this.world.ntaille[zone] >= 180 && this.enMer(o, zone).filter((s) => this.connu(s, o) && this.aMoi(s, o)).length < MER_MAX); },
    placeFond(u, zone) { // au large, vers 14 cases du port le plus proche, sinon du navire
      const w = this.world, n = w.n, Z = w.nzones(), F = w.fleuve; let c = u, bd = 1e9; for (const b of this.ports(u.o, zone)) { const d = MM.hypot(b.x - u.x, b.z - u.z); if (d < bd) { bd = d; c = b; } } const L = [], R = 45; for (let j = Math.max(3, Math.floor(c.z - R)); j < Math.min(n - 7, c.z + R); j++) for (let i = Math.max(3, Math.floor(c.x - R)); i < Math.min(n - 7, c.x + R); i++) { const d = MM.hypot(i + 1.5 - c.x, j + 1.5 - c.z); if (d > 6 && d <= R && Z[j * n + i] === zone) L.push([Math.abs(d - 14), i, j]); } L.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
      for (const [m, e] of [[2, 9], [1, 6]]) for (const [, i, j] of L) { let ok = true; for (let b = -m; b < 3 + m && ok; b++) for (let a = -m; a < 3 + m; a++) { const k = (j + b) * n + i + a; if (Z[k] !== zone || w.occ[k] || (F && F[k]) || (a >= 0 && a < 3 && b >= 0 && b < 3 && w.resAt[k])) { ok = false; break; } } if (ok) for (const s of w.sites) if (MM.hypot(s.x - i - 1.5, s.z - j - 1.5) < e) { ok = false; break; } if (ok) return [i, j]; } return null;
    },
    fondCache(u, neuf) { // [i, j, numéro ou -1]
      if (this.sure) return this.fondSur(u, neuf);
      const w = this.world, zone = w.nzoneAt(u.x, u.z), pris = new Set(); if (!zone) return null; for (const q of this.units.values()) if (q !== u && q.o === u.o && q.ord.k === 'prospecte' && q.ord.auto) pris.add(q.ord.auto.join()); let b = null, bd = 1e9; const T = this.enMer(u.o, zone);
      for (const s of T) { if (this.connu(s, u.o) || w.occ[s.j * w.n + s.i] || pris.has([s.i, s.j].join())) continue; const d = MM.hypot(s.x - u.x, s.z - u.z); if (d < bd) { bd = d; b = [s.i, s.j, s.n]; } } if (b) return b;
      const K = T.filter((s) => this.connu(s, u.o) && this.aMoi(s, u.o)); if (pris.size || K.length >= MER_MAX || w.ntaille[zone] < 180 || !(neuf || !K.some((s) => !w.occ[s.j * w.n + s.i]))) return null; const c = this.placeFond(u, zone); return c ? [c[0], c[1], -1] : null;
    },
    cherche(u, neuf, tour) { // neuf : le joueur vient de le demander ; tour : il continue ensuite tout seul
      if (this.sure && (tour || u.ord.tour || this._tour)) { const c = this.explore(u); if (c) { const p = this.players[u.o]; p.fonds = p.fonds || []; if (p.fonds.length > 80) p.fonds.splice(0, 40); if (c[2] && !(u.ord.ronde || u.ord.k === 'monte')) this.ev.push({ k: 'rondemer', o: u.o, x: u.x, z: u.z }); this.set(u, c[2] ? { k: 'prospecte', x: c[0] + 0.5, z: c[1] + 0.5, seul: 1, auto: null, tour: 1, ronde: 1 } : { k: 'prospecte', x: c[0] + 1.5, z: c[1] + 1.5, seul: 1, auto: [c[0], c[1]], tour: 1 }); return true; } if (this.mesure) { this.set(u, { k: 'idle' }); this.ev.push({ k: 'finlarge', o: u.o, x: u.x, z: u.z, plein: 1 }); return false; } }
      if (!this.merFacile) return avant.cherche.call(this, u); const c = this.fondCache(u, neuf); if (!c) { const z = this.zoneDe(u); this.set(u, { k: 'idle' }); if (neuf) this.ev.push({ k: 'finlarge', o: u.o, x: u.x, z: u.z, plein: this.sure && z && this.libresMer(u.o, z) > 0 ? 1 : 0, reste: this.resteAuLarge(u.o, z) }); return false; }
      this.players[u.o].fonds = this.players[u.o].fonds || []; this.set(u, { k: 'prospecte', x: c[0] + 1.5, z: c[1] + 1.5, seul: 1, auto: [c[0], c[1]] }); return true;
    },
    fondLibre(i, j) { const w = this.world, n = w.n; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const k = (j + b) * n + i + a; if (w.occ[k] || w.siteAt[k] || w.resAt[k]) return false; } return true; },
    sondeMer(p, x, z, u) { // en exploration, un gisement pris ou trouvé entre-temps ne dit rien : le navire continue
      const w = this.world, e = { k: 'sonde', o: p.i, x, z, R: 6, mer: 1, n: 0, seul: 1 }, [i, j] = u.ord.auto; let s = w.siteEn(i, j); if (s && (s.i !== i || s.j !== j)) s = null;
      if (!s || this.connu(s, p.i) || w.occ[j * w.n + i]) { const c = !u.ord.tour ? this.fondCache(u, 1) : !s && this.fondLibre(i, j) ? [i, j, -1] : null; s = !c ? null : c[2] >= 0 ? w.sites[c[2]] : this.nouveauGisement(c[0], c[1], 1); }
      if (s) { e.n = this.trouve(p, [s]); e.gx = s.x; e.gz = s.z; } if (e.n || !u.ord.tour) this.ev.push(e); return e;
    },
    /* ---- gisements révélés en cours de partie : S.forees, dans l'ordre, pour les retrouver à la reprise ---- */
    ajouteGisement(i, j, mer) { // mer : 1, ou 'gold', 'stone' pour une zone devenue emplacement de mine (veines.js), suivi de + si elle est riche
      if (typeof mer === 'string') return this.ajouteVeine(i, j, mer); const w = this.world, n = w.n, t = mer ? 3 : 2, s = { cle: 'petrole', i, j, x: i + t / 2, z: j + t / 2, gros: 0, neuf: 1, n: w.sites.length }; if (mer) s.mer = 1; w.sites.push(s); for (let b = 0; b < t; b++) for (let a = 0; a < t; a++) w.siteAt[(j + b) * n + i + a] = w.sites.length; return s; },
    nouveauGisement(i, j, mer) { (this.forees = this.forees || []).push(mer ? [i, j, 1] : [i, j]); return this.ajouteGisement(i, j, mer); },
    reprendGisements() { for (const [i, j, mer] of this.forees || []) this.ajouteGisement(i, j, mer); },
    centres(o) { return [...this.blds.values()].filter((b) => b.o === o && b.t === 'halle' && b.p >= 1); },
    porte(h) { return [h.x, h.z + h.s / 2 + 0.6]; }, // devant le centre : d'où partent les villageois
    aPied(h, i, j) { const [x, z] = this.porte(h); return this.world.reachable(x, z, [i, j, i + 1, j + 1], 1); },
    placeGisement(h, r0 = 12, pris = []) { // un terrain libre et plat autour d'un centre, le plus près possible de r0 cases
      const w = this.world, n = w.n, L = []; for (const R of [26, 45]) {
        L.length = 0; for (let j = Math.max(2, Math.floor(h.z - R)); j < Math.min(n - 4, h.z + R); j++) for (let i = Math.max(2, Math.floor(h.x - R)); i < Math.min(n - 4, h.x + R); i++) { const d = MM.hypot(i + 1 - h.x, j + 1 - h.z); if (d < 7 || d > R) continue; L.push([Math.abs(d - r0), i, j]); } L.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
        for (const bois of [0, 1]) for (const [, i, j] of L) { // au besoin sous des arbres, qu'on coupera
          let ok = true, lo = 99, hi = -99; for (let b = -1; b < 3 && ok; b++) for (let a = -1; a < 3; a++) { const k = (j + b) * n + i + a, dans = a >= 0 && a < 2 && b >= 0 && b < 2; if (w.water[k] || w.occ[k] || (w.siteAt[k] && dans) || (w.fleuve && w.fleuve[k]) || (dans && (w.solid[k] && !w.resAt[k] || (w.resAt[k] && !(bois && w.res[w.resAt[k]].kind === 'tree'))))) { ok = false; break; } if (dans) { const q = w.height(i + a + 0.5, j + b + 0.5); lo = Math.min(lo, q); hi = Math.max(hi, q); } }
          if (!ok || hi - lo > 0.9) continue; for (const s of w.sites) if (MM.hypot(s.x - i - 1, s.z - j - 1) < 3) { ok = false; break; } if (pris.some((q) => MM.hypot(q[0] - i, q[1] - j) < 3)) ok = false; if (ok) for (const c of w.cairns) if (MM.hypot(c.x - i - 1, c.z - j - 1) < 4.5) { ok = false; break; }
          if (ok) for (const b of this.blds.values()) if (b.o !== h.o && MM.hypot(b.x - i - 1, b.z - j - 1) < 7) { ok = false; break; } if (ok && this.aPied(h, i, j)) return [i, j];
        }
      } return null;
    },
    deblaie(i, j) { const w = this.world; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const k = w.resAt[(j + b) * w.n + i + a]; if (k) { const r = w.res[k]; w.removeRes(r); this.ev.push({ k: 'deplete', r, x: r.x, z: r.z }); } } },
    revele(i, j) { this.deblaie(i, j); return this.nouveauGisement(i, j); },
    aMoi(s, o) { const b = this.blds.get(this.world.occ[s.j * this.world.n + s.i]); return !b || (b.o === o && !!BUILDINGS[b.t].cle); }, // libre, ou déjà exploité par ce peuple
    petroleDe(o, R = PAYS_PETROLE) { const C = this.centres(o); return this.world.sites.filter((s) => !s.mer && this.sorte(s, o) === 'petrole' && C.some((h) => MM.hypot(s.x - h.x, s.z - h.z) < R)); },
    acquis(p) { // la ville déjà bâtie d'un départ avancé ne doit pas enfermer ses habitants : on retire le bâtiment qui bouche le passage
      const r = avant.acquis.call(this, p); if (!this.facile || !this.o.era || p.i !== this.players.length - 1) return r; const w = this.world, n = w.n; // une fois toutes les villes posées : le voisin peut aussi gêner
      for (const o of this.players) { const h = this.centres(o.i)[0]; if (h) for (let q = 0; q < 6; q++) {
        const [x, z] = this.porte(h), Z = w.zones(), v = w.zoneAt(x, z), T = []; for (let k = 0; k < n * n; k++) if (Z[k] === v) T.push(k); if (T.length > 200) break;
        const V = new Set(); for (const k of T) for (const d of [1, -1, n, -n]) { const b = this.blds.get(w.occ[k + d]); if (b && b.t !== 'halle') V.add(b); } const L = [...V].sort((a, b) => (b.t === 'chaumiere') - (a.t === 'chaumiere') || b.id - a.id), b = L[0]; if (!b) break;
        this.blds.delete(b.id); this.stamp(b, false); this.players[b.o].cap -= placesLogis(this, b);
      } if (this.cles && this.o.era >= 6) o.el = this.courant(o.i); } return r;
    },
    /* ---- un gisement sûr près de chaque centre ---- */
    assurePetrole(p) {
      for (const h of this.centres(p.i)) { if (h.pet) continue; h.pet = 1; const L = this.world.sites.filter((s) => !s.mer && this.sorte(s, p.i) === 'petrole' && MM.hypot(s.x - h.x, s.z - h.z) < PRES_CENTRE && this.aMoi(s, p.i)).sort((a, b) => MM.hypot(a.x - h.x, a.z - h.z) - MM.hypot(b.x - h.x, b.z - h.z) || a.n - b.n).filter((s) => this.world.occ[s.j * this.n + s.i] || this.aPied(h, s.i, s.j)); // celui qu'on exploite déjà ne compte pas : il en faut un libre
        let s = L.find((q) => !this.world.occ[q.j * this.n + q.i]); if (!s) { const c = this.placeGisement(h); if (c) s = this.revele(c[0], c[1]); } if (s && this.trouve(p, [s]) && this.t > 1) this.ev.push({ k: 'gisements', o: p.i, n: 1 }); }
    },
    tickCles() { avant.tickCles.call(this); if (this.facile) for (const p of this.players) if (p.alive && p.era >= 5) this.assurePetrole(p); },
    /* ---- prospecter sans choisir de lieu ---- */
    resteAChercher(o) { if (this.mesure) return this.trouvesTerre(o) < this.reserveTerre(o); if (this.sure) return this.libresTerre(o) < LIBRES_TERRE; const L = this.petroleDe(o); return L.some((s) => !this.connu(s, o) && !this.world.occ[s.j * this.n + s.i]) || L.filter((s) => this.connu(s, o) && this.aMoi(s, o)).length < GIS_MAX; }, // avant V_SURE
    libresTerre(o) { return this.petroleDe(o, 45).filter((s) => this.connu(s, o) && !this.world.occ[s.j * this.n + s.i]).length; },
    cachette(o, u) { // [i, j, numéro du gisement caché, ou -1 pour un nouveau] ; null : le sous-sol du pays est entièrement connu
      const C = this.centres(o), w = this.world, pris = new Set(); for (const q of this.units.values()) if (q !== u && q.o === o && q.ord.k === 'prospecte' && q.ord.auto) pris.add(q.ord.auto.join()); if (!C.length || (this.mesure && this.trouvesTerre(o) + pris.size >= this.reserveTerre(o))) return null;
      let b = null, bd = 1e9; for (const s of this.petroleDe(o)) { if (this.connu(s, o) || w.occ[s.j * w.n + s.i] || pris.has([s.i, s.j].join())) continue; for (const h of C) { const d = MM.hypot(s.x - h.x, s.z - h.z); if (d < bd && this.aPied(h, s.i, s.j)) { bd = d; b = [s.i, s.j, s.n]; } } } if (b) return b;
      if (this.petroleDe(o).filter((s) => this.connu(s, o) && this.aMoi(s, o)).length + pris.size >= GIS_MAX && !this.sure) return null; if (this.sure && !this.mesure && this.libresTerre(o) + pris.size >= LIBRES_TERRE) return null; const h = C[(this.forees || []).length % C.length], c = pris.size && !this.sure ? null : this.placeGisement(h, 14, this.sure ? [...pris].map((q) => q.split(',').map(Number)) : []); return c ? [c[0], c[1], -1] : null;
    },
    prospecteSeul(u) { const c = this.cachette(u.o, u); if (!c) return false; const q = u.ord.k === 'prospecte' ? u.ord.back : u.ord; this.give(u, { k: 'prospecte', x: c[0] + 1, z: c[1] + 1, auto: [c[0], c[1]], back: q && (q.k === 'gather' || q.k === 'farm' || q.k === 'negoce') ? q : null }); return true; },
    prospecte(u, o, st) { if (o.ronde) { if (MM.hypot(u.x - o.x, u.z - o.z) < 2.5 || u.fail > 3) o.s = 1; else { if (!u.path) this.goto(u, [Math.floor(o.x), Math.floor(o.z), Math.floor(o.x), Math.floor(o.z)], 0); if (this.step(u, st.speed)) { u.path = null; u.fail = (u.fail || 0) + 1; } return; } u.path = null; u.fail = 0; this.players[u.o].fonds.push([Math.round(o.x), Math.round(o.z)]); if (u.next && u.next.length) this.done(u); else this.cherche(u, 0, 1); return; }
      this._auto = o.auto ? u : null; this._tour = o.tour || 0; const r = avant.prospecte.call(this, u, o, st); this._auto = null; this._tour = 0; return r; },
    sonde(p, x, z, mer) {
      const u = this._auto; if (u && mer) return this.sondeMer(p, x, z, u); if (!u || mer) return avant.sonde.call(this, p, x, z, mer); u.ord.fini = 1; const e = { k: 'sonde', o: p.i, x, z, R: 6, mer: 0, n: 0, auto: 1 }, w = this.world; let [i, j] = u.ord.auto, s = w.siteEn(i, j); if (s && (s.i !== i || s.j !== j)) s = null;
      if (!s || this.connu(s, p.i) || w.occ[j * w.n + i]) { const c = this.cachette(p.i, u); if (!c) s = null; else s = c[2] >= 0 ? w.sites[c[2]] : this.revele(c[0], c[1]); } // la place a pu être prise pendant le trajet
      if (s) { e.n = this.trouve(p, [s]); e.gx = s.x; e.gz = s.z; } this.ev.push(e); return e;
    },
    updateVis() { if (_aReprendre && !this.forees) { this.forees = _aReprendre.map((q) => q.slice()); this.reprendGisements(); } return avant.updateVis.call(this); }, // à la reprise, avant de relire ce que chacun a découvert
    save() { const d = avant.save.call(this); if (this.forees) d.forees = this.forees; return d; },
  });
}
{ const f = Sim.load; Sim.load = function (d, ...a) { let S; _aReprendre = d.forees || null; try { S = f.call(this, d, ...a); } finally { _aReprendre = null; } if (S && S.petr && S.o.v < V_FACILE) S.o.sg = 1; if (S && S.petr && S.o.v < V_MERF) S.o.sh = 1; if (S && S.petr && S.o.v < V_SURE) S.o.sl = 1; if (S && S.petr && S.o.v < V_JUSTE) S.o.sju = 1; return S; }; } // sauvegardes solo
