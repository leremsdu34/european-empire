/* European Empire — pétroliers : des navires qui cherchent les gisements au large.
   Recherche « Prospection en mer » au port civil, puis formation de pétroliers. Un pétrolier sonde seul la mer, de proche en proche, en suivant les traces d'huile,
   ou va sonder l'endroit qu'on lui montre. Les autres navires ne sondent plus ; « Imagerie en 3D » porte ses sondages plus loin au lieu de tout montrer.
   Actif dans les parties v >= V_PETROLIER ; une partie solo plus ancienne le reçoit quand on la reprend (o.sm). À charger après garnison, avant ai. */
'use strict';
const V_PETROLIER = 30, PORTEE_MER = 18, PORTEE_MER3D = 27;
const V_MONTEUR = 36; // seuls les pétroliers montent les plateformes en mer ; une partie solo plus ancienne le reçoit quand on la reprend (o.sp)
TECHS.offshore = { ...pet('Prospection en mer', 'port', 7, '', { gold: 160, fer: 40 }, 35, [], 'Des navires équipés d’une tour de forage cherchent le pétrole au large. Permet de former des pétroliers dans ce port.'), large: 1 };
UNITS.navpetrole = { name: 'Pétrolier', cls: 'nav', era: 7, cost: { wood: 60, gold: 140 }, time: 24, hp: 260, atk: 0, rate: 2, range: 0, arm: [2, 4], speed: 2.4, los: 9, eng: 1, from: 'port', desc: 'Cherche seul les gisements de pétrole au large. Une fois un gisement trouvé, monte dessus une plateforme en mer.' };
FORMS.navpetrole = { 7: {} }; NAVIRES._.navpetrole = { 7: 'Pétrolier' };
{ // deux recherches changent de sens avec les pétroliers
  const large = () => typeof G !== 'undefined' && G.S && G.S.large, mot = (T, k, neuf) => { const vieux = T[k]; Object.defineProperty(T, k, { enumerable: true, configurable: true, get: () => (large() ? neuf : vieux) }); };
  mot(BUILDINGS.plateforme, 'desc', 'Sur un gisement en mer découvert. Seul un pétrolier peut la monter : il se rend sur place et y travaille. 120 pétrole par minute, à protéger des navires et des avions.');
  mot(TECHS.imagerie, 'desc', 'Satellites et calculs dessinent le sous-sol. Les sondages de tes pétroliers portent moitié plus loin.');
  mot(TECHS.petrolier, 'name', 'Achat de brut'); mot(TECHS.petrolier, 'desc', 'Des navires de commerce livrent du brut acheté à l’étranger : 30 pétrole par minute tant que tu gardes un port, même sans gisement.');
}
{
  const P = Sim.prototype, avant = {}; for (const k of ['techState', 'train', 'porteeSonde', 'sonde', 'prospecte', 'lance', 'plateformeOk']) avant[k] = P[k];
  Object.defineProperty(P, 'large', { get() { return this.petr && (this.o.v >= V_PETROLIER || !!this.o.sm); } });
  Object.assign(P, {
    aDuLarge() { return this.world.sites.some((s) => s.mer); },
    techState(p, id) { return TECHS[id].large && (!this.large || !this.aDuLarge()) ? 'hidden' : avant.techState.call(this, p, id); },
    train(b, id) { return id === 'navpetrole' && (!this.large || this.players[b.o].tech.offshore !== 2) ? 'no' : avant.train.call(this, b, id); },
    porteeSonde(p, mer) { return mer && this.large ? (p.mods.gisMer > 0 ? PORTEE_MER3D : PORTEE_MER) * (this.n > 200 ? 1.5 : 1) : avant.porteeSonde.call(this, p); },
    sonde(p, x, z, mer) { const e = avant.sonde.call(this, p, x, z, mer); if (this._seul) e.seul = 1; if (mer && this.large) { (p.fonds = p.fonds || []).push([Math.round(x), Math.round(z)]); p.huile = e.d ? [Math.round(x + e.dx), Math.round(z + e.dz)] : null; } return e; },
    /* ---- recherche automatique ---- */
    resteAuLarge(o, zone) { const g = this.players[o].gis || []; return this.world.sites.some((s) => s.mer && !g.includes(s.n) && this.world.nzoneAt(s.x, s.z) === zone); },
    prochainFond(u) { // le prochain endroit à sonder : vers les traces d'huile, sinon le plus proche encore inconnu
      const p = this.players[u.o], w = this.world, n = w.n, zone = w.nzoneAt(u.x, u.z), Z = w.nzones(); if (!zone || !this.resteAuLarge(u.o, zone)) return null; const R = this.porteeSonde(p, 1), F = (p.fonds || []).slice();
      for (const q of this.units.values()) if (q !== u && q.o === u.o && q.t === 'navpetrole' && q.ord.k === 'prospecte') F.push([q.ord.x, q.ord.z]); // chacun son coin de mer
      const vu = (x, z, d) => F.some((f) => MM.hypot(f[0] - x, f[1] - z) < d);
      if (p.huile) { const [hx, hz] = p.huile; if (!vu(hx, hz, R)) { const dx = hx - u.x, dz = hz - u.z, d = MM.hypot(dx, dz) || 1, k = Math.min(1, Math.max(d - R * 0.4, 3) / d), c = w.versEau(u.x + dx * k, u.z + dz * k, zone, 10); if (c && !vu(c[0], c[1], R * 0.4)) return c; } }
      for (const [r, e] of [[0.5, 0.75], [0.3, 0.4], [0.2, 0.25]]) { // de plus en plus serré, pour les baies
        const pas = Math.max(3, Math.round(R * r)); let best = null, bd = 1e9; for (let j = pas >> 1; j < n; j += pas) for (let i = pas >> 1; i < n; i += pas) { if (Z[j * n + i] !== zone || vu(i + 0.5, j + 0.5, R * e)) continue; const d = MM.hypot(i + 0.5 - u.x, j + 0.5 - u.z); if (d < bd) { bd = d; best = [i + 0.5, j + 0.5]; } } if (best) return best;
      } return null;
    },
    cherche(u) { const c = this.prochainFond(u); if (!c) { this.set(u, { k: 'idle' }); this.ev.push({ k: 'finlarge', o: u.o, x: u.x, z: u.z, reste: this.resteAuLarge(u.o, this.world.nzoneAt(u.x, u.z)) }); return false; } this.set(u, { k: 'prospecte', x: c[0], z: c[1], seul: 1 }); return true; },
    prospecte(u, o, st) {
      if (u.t !== 'navpetrole') return avant.prospecte.call(this, u, o, st); const q = u.next && u.next.length; this._seul = !!o.seul; avant.prospecte.call(this, u, o, st); this._seul = false; if (o.s < DUREE_SONDE || !(o.s > 0)) return;
      const p = this.players[u.o]; p.fonds.push([Math.round(o.x), Math.round(o.z)]); if (o.seul && !q) this.cherche(u); // l'endroit visé compte même s'il n'a pas pu être atteint
    },
    lance(b, u) { if (u.t === 'navpetrole' && b.rx === undefined) { this.cherche(u); return; } return avant.lance.call(this, b, u); },
    /* ---- plateformes : un pétrolier va sur place et la monte ---- */
    plateformeOk(o, i, j) {
      if (!this.offMer) return avant.plateformeOk.call(this, o, i, j); const w = this.world, s = w.siteEn(i, j); if (!s || !s.mer || s.i !== i || s.j !== j || !this.connu(s, o)) return false; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (w.occ[(j + b) * w.n + i + a]) return false;
      for (const u of this.units.values()) if (estNavire(u) && !(u.o === o && u.t === 'navpetrole') && u.x > i - 0.7 && u.x < i + 3.7 && u.z > j - 0.7 && u.z < j + 3.7) return false; return true;
    },
    monterPlateformes(o, cells, us) { // renvoie le nombre de chantiers ouverts ; le pétrolier le plus proche s'en charge
      const w = this.world; let n = 0; for (const c of cells) {
        if (!Array.isArray(c) || !Number.isInteger(c[0]) || !Number.isInteger(c[1])) continue; const s = w.siteEn(c[0], c[1]); if (!s) continue; const zone = w.nzoneAt(s.x, s.z), L = us.filter((u) => u.t === 'navpetrole' && w.nzoneAt(u.x, u.z) === zone).sort((a, b) => (a.ord.k === 'monte') - (b.ord.k === 'monte') || MM.hypot(a.x - s.x, a.z - s.z) - MM.hypot(b.x - s.x, b.z - s.z) || a.id - b.id); if (!L.length) continue;
        const [i, j] = c; if (!this.can(this.players[o], this.cost(this.players[o], 'b', 'plateforme'))) break; if (!this.canPlace('plateforme', o, i, j)) continue; const Z = w.nzones();
        for (const u of this.units.values()) if (u.o === o && u.t === 'navpetrole' && u.x > i - 0.7 && u.x < i + 3.7 && u.z > j - 0.7 && u.z < j + 3.7) { const q = w.proche(u.x, u.z, 8, (k) => Z[k] === zone && (k % w.n < i - 1 || k % w.n > i + 3 || ((k / w.n) | 0) < j - 1 || ((k / w.n) | 0) > j + 3)); if (q) { u.x = u.px = q[0]; u.z = u.pz = q[1]; u.path = null; } } // il se range à côté du chantier
        const b = this.place(o, 'plateforme', i, j, null); if (!b || !b.id) continue; n++;
        this.versPlateforme(L[0], b);
      } return n;
    },
    versPlateforme(u, b) { const q = u.ord, seul = (q.k === 'prospecte' && q.seul) || (q.k === 'monte' && q.seul) ? 1 : 0; this.give(u, { k: 'monte', id: b.id, seul }, q.k === 'monte' && q.id !== b.id); },
    monteMer(u, o, st) {
      const b = this.blds.get(o.id); if (!b || b.o !== u.o || b.p >= 1 || u.fail > 6) { const q = u.next && u.next.length; this.done(u); if (b && o.seul && !q && this.resteAuLarge(u.o, this.world.nzoneAt(u.x, u.z))) this.cherche(u); return; }
      o.la = this.dist(u, b) < 2.2 ? 1 : 0; u.act = o.la; if (o.la) { u.path = null; this.face(u, b); } else { if (!u.path) { const c = this.world.versEau(b.x + (u.x > b.x ? 2.6 : -2.6), b.z + (u.z > b.z ? 2.6 : -2.6), this.world.nzoneAt(u.x, u.z), 8) || [b.x, b.z]; this.goto(u, [Math.floor(c[0]), Math.floor(c[1]), Math.floor(c[0]), Math.floor(c[1])], 0); } if (this.step(u, st.speed)) { u.path = null; u.fail = (u.fail || 0) + 1; } } if (o.la) { u.fail = 0; u.sfx = (u.sfx || 0) - TICK; if (u.sfx <= 0) { u.sfx = 0.9; this.ev.push({ k: 'hammer', x: b.x, z: b.z, o: u.o }); } }
    },
    enChantier(b) { if (!this.offMer) return this.ports(b.o).length > 0; for (const u of this.units.values()) if (u.o === b.o && u.ord.k === 'monte' && u.ord.id === b.id && u.ord.la) return true; return false; },
    sitesLibres(o, zone) { const w = this.world; return w.sites.filter((s) => s.mer && this.connu(s, o) && w.nzoneAt(s.x, s.z) === zone && !w.occ[s.j * w.n + s.i]); },
  });
  Object.defineProperty(P, 'offMer', { get() { return this.large && (this.o.v >= V_MONTEUR || !!this.o.sp); } });
}
{ const f = Sim.load; Sim.load = function (...a) { const S = f.apply(this, a); if (S && S.petr && S.o.v < V_MONTEUR) S.o.sp = 1; if (S && S.petr && S.o.v < V_PETROLIER) S.o.sm = 1; return S; }; } // sauvegardes solo
/* ---------- ordinateur ---------- */
{
  const f = aiMer; aiMer = function (S, p, U, B, work, home, wips, erect, spare) {
    const r = f(S, p, U, B, work, home, wips, erect, spare); if (!S.large || p.era < 7 || !S.aDuLarge()) return r; const b = B.find((q) => q.t === 'port' && q.p >= 1); if (!b) return r; const zone = S.zonePort(b), L = U.filter((u) => u.t === 'navpetrole');
    if (S.offMer) { // finir un chantier abandonné, puis en ouvrir un
      const M = L.filter((u) => u.ord.k !== 'monte'), C = B.filter((q) => q.t === 'plateforme'), seule = C.find((q) => q.p < 1 && !L.some((u) => u.ord.k === 'monte' && u.ord.id === q.id)); if (M.length && seule) S.versPlateforme(M[0], seule); else if (M.length && C.length < 2 && Object.entries(S.cost(p, 'b', 'plateforme')).every(([k, v]) => p[k] >= v * 1.2)) { const s = S.sitesLibres(p.i, zone).find((q) => S.canPlace('plateforme', p.i, q.i, q.j)); if (s) S.monterPlateformes(p.i, [[s.i, s.j]], M); }
    }
    if (!S.resteAuLarge(p.i, zone) && !(S.offMer && !L.length && B.filter((q) => q.t === 'plateforme' && q.p >= 1).length < 2 && S.sitesLibres(p.i, zone).length)) return r;
    if (S.techState(p, 'offshore') === 'ok') { if (b.q.length < 2 && spare(S.cost(p, 'tech', 'offshore'))) S.research(b, 'offshore'); return r; }
    if (p.tech.offshore === 2 && !L.length && b.q.length < 2 && !b.q.some((q) => q.id === 'navpetrole') && S.t > (p.a.petT || 0) && spare(S.cost(p, 'u', 'navpetrole'))) { p.a.petT = S.t + 60; S.train(b, 'navpetrole'); }
    for (const u of L) if (u.ord.k === 'idle' && S.prochainFond(u)) S.cherche(u); return r;
  };
}
