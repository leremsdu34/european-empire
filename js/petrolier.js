/* European Empire — pétroliers : des navires qui cherchent les gisements au large.
   Recherche « Prospection en mer » au port civil, puis formation de pétroliers. Un pétrolier sonde seul la mer, de proche en proche, en suivant les traces d'huile,
   ou va sonder l'endroit qu'on lui montre. Les autres navires ne sondent plus ; « Imagerie en 3D » porte ses sondages plus loin au lieu de tout montrer.
   Actif dans les parties v >= V_PETROLIER ; une partie solo plus ancienne le reçoit quand on la reprend (o.sm). À charger après garnison, avant ai. */
'use strict';
const V_PETROLIER = 30, PORTEE_MER = 18, PORTEE_MER3D = 27;
TECHS.offshore = { ...pet('Prospection en mer', 'port', 7, '', { gold: 160, fer: 40 }, 35, [], 'Des navires équipés d’une tour de forage cherchent le pétrole au large. Permet de former des pétroliers dans ce port.'), large: 1 };
UNITS.navpetrole = { name: 'Pétrolier', cls: 'nav', era: 7, cost: { wood: 60, gold: 140 }, time: 24, hp: 260, atk: 0, rate: 2, range: 0, arm: [2, 4], speed: 2.4, los: 9, eng: 1, from: 'port', desc: 'Cherche seul les gisements de pétrole au large. Une fois un gisement trouvé, monte dessus une plateforme en mer.' };
FORMS.navpetrole = { 7: {} }; NAVIRES._.navpetrole = { 7: 'Pétrolier' };
{ // deux recherches changent de sens avec les pétroliers
  const large = () => typeof G !== 'undefined' && G.S && G.S.large, mot = (T, k, neuf) => { const vieux = T[k]; Object.defineProperty(T, k, { enumerable: true, configurable: true, get: () => (large() ? neuf : vieux) }); };
  mot(TECHS.imagerie, 'desc', 'Satellites et calculs dessinent le sous-sol. Les sondages de tes pétroliers portent moitié plus loin.');
  mot(TECHS.petrolier, 'name', 'Achat de brut'); mot(TECHS.petrolier, 'desc', 'Des navires de commerce livrent du brut acheté à l’étranger : 30 pétrole par minute tant que tu gardes un port, même sans gisement.');
}
{
  const P = Sim.prototype, avant = {}; for (const k of ['techState', 'train', 'porteeSonde', 'sonde', 'prospecte', 'lance']) avant[k] = P[k];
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
  });
}
{ const f = Sim.load; Sim.load = function (...a) { const S = f.apply(this, a); if (S && S.petr && S.o.v < V_PETROLIER) S.o.sm = 1; return S; }; } // sauvegardes solo
/* ---------- ordinateur ---------- */
{
  const f = aiMer; aiMer = function (S, p, U, B, work, home, wips, erect, spare) {
    const r = f(S, p, U, B, work, home, wips, erect, spare); if (!S.large || p.era < 7 || !S.aDuLarge()) return r; const b = B.find((q) => q.t === 'port' && q.p >= 1); if (!b || !S.resteAuLarge(p.i, S.zonePort(b))) return r;
    if (S.techState(p, 'offshore') === 'ok') { if (b.q.length < 2 && spare(S.cost(p, 'tech', 'offshore'))) S.research(b, 'offshore'); return r; }
    const L = U.filter((u) => u.t === 'navpetrole'); if (p.tech.offshore === 2 && !L.length && b.q.length < 2 && !b.q.some((q) => q.id === 'navpetrole') && S.t > (p.a.petT || 0) && spare(S.cost(p, 'u', 'navpetrole'))) { p.a.petT = S.t + 60; S.train(b, 'navpetrole'); }
    for (const u of L) if (u.ord.k === 'idle' && S.prochainFond(u)) S.cherche(u); return r;
  };
}
