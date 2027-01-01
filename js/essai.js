/* European Empire — terrain d'essai : une carte à part pour essayer tout le matériel, face à un seul ennemi tout proche qui n'attaque jamais.
   Une partie d'essai porte o.essai ; toutes les autres ignorent ce fichier. Elle n'est jamais sauvegardée, la partie en cours reste donc intacte.
   Options : o.rip, l'ennemi riposte à qui lui tire dessus ; o.r.fog, brouillard ou tout visible. À charger après ai. */
'use strict';
const ESSAI = {
  n: 96, stock: 9999, vite: 8, retour: 30, rebati: 60, // réserves toujours pleines ; production 8 fois plus rapide ; secondes avant qu'une cible détruite revienne
  camps: (n) => [{ x: Math.round(n * 0.3), z: Math.round(n * 0.62) }, { x: Math.round(n * 0.7), z: Math.round(n * 0.62) }],
  colline: (n) => [{ x: Math.floor(n / 2) + 0.5, z: Math.round(n * 0.86) + 0.5 }],
  sol(i, j, n, nz) { // la mer au nord avec un îlot, une grande plaine au sud, une colline entre les camps
    const c = n / 2, cote = n * 0.4 + MM.sin(i / 8) * 1.5 + MM.sin(i / 3.7) * 0.6, ile = smooth(8, 5, MM.hypot((i - c) * 0.8, j - n * 0.16)), mer = smooth(cote + 2, cote - 2.5, j) * (1 - ile), but = smooth(11, 3, MM.hypot(i - c, j - n * 0.86));
    return (0.4 + nz(i / 13, j / 13) * 0.35 + but * 1.9) * (1 - mer) - 1.7 * mer;
  },
};
/* hors des listes : cette carte n'est proposée ni à l'accueil ni en ligne, seulement par le bouton du terrain d'essai */
Object.defineProperty(MAPS, 'essai', { enumerable: false, value: { name: 'Terrain d’essai', desc: 'Tout le matériel, un ennemi immobile', essai: 1, water: 0.1, forest: 0.3, hills: 0.3, th: [[1.05, 0.96, 0.96], [1.25, 1.02, 1.0], [0.8, 0.8, 0.84]], bois: ['oak', 'birch', 'pine', 'oak'] } });
{
  const P = Sim.prototype, { acquis, tick, tickUnit, tickBuilding, findEnemy, damage, checkEnd, courant, manque } = P;
  const connu = (S, t) => !(UNITS[t].v > (S.o.v || 0)) && t !== 'avionpont' && t !== 'colon' && t !== 'eclaireur';
  const riposte = (S) => !!S.o.rip && S.t - (S.players[1].tire ?? -99) < 15;
  Object.assign(P, {
    /* le deuxième camp est bâti en dernier : tout le monde est en place, on installe le matériel */
    acquis(p) { const r = acquis.call(this, p); if (this.o.essai && p.i === this.players.length - 1) this.materielEssai(); return r; },
    placeEssai(x, z, ecart, mer, zone) { const w = this.world, Z = mer ? w.nzones() : w.zones(), n = w.n; return w.proche(x, z, 30, (k) => { if (Z[k] !== zone || (!mer && (w.occ[k] || w.solid[k]))) return false; const a = (k % n) + 0.5, b = ((k / n) | 0) + 0.5; for (const u of this.units.values()) if (!u.gar && MM.hypot(u.x - a, u.z - b) < ecart) return false; return true; }); },
    poseEssai(t, o, x, z) { const mer = UNITS[t].cls === 'nav', w = this.world, zone = mer ? w.nzoneAt(this.n * 0.3, this.n * 0.24) : w.zoneAt(w.starts[o].x, w.starts[o].z + 3), c = this.placeEssai(x, z, mer ? (UNITS[t].nb || t === 'transport' ? 6.5 : 5) : UNITS[t].cls === 'siege' || UNITS[t].cls === 'cav' ? 2.2 : 1.5, mer, zone); return c && this.addUnit(t, o, c[0], c[1]); },
    materielEssai() {
      const e0 = this.o.era || 0, E = this.players[1], T = Object.keys(UNITS).filter((t) => UNITS[t].era <= e0 && UNITS[t].cls !== 'air' && connu(this, t)), n = this.n; this.met = 1; E.aiT = 1e9; // l'ordinateur ne réfléchit pas : il ne bâtit, ne traite ni n'attaque
      for (const p of this.players) for (const k of TOUTES) p[k] = ESSAI.stock;
      const sauf = ['grandcairn', 'universite', 'campement', 'tentes'], B = Object.keys(BUILDINGS).filter((t) => { const D = BUILDINGS[t]; return D.era <= e0 && !(D.v > (this.o.v || 0)) && !D.wall && !D.gate && !D.cle && !D.mer && !sauf.includes(t); }); // ce que le départ n'offre pas encore : les bâtiments propres à l'époque choisie
      for (const p of this.players) { const h = [...this.blds.values()].find((b) => b.o === p.i && b.t === 'halle'); for (const t of B) { if (this.count(p.i, t, false)) continue; if (estPort(t)) { const v = aiRive(this, p, h); if (v) this.addBuilding(t, p.i, v[0], v[1], true); continue; } let b = null; for (let q = 0; q < 6 && !b; q++) b = aiPlace(this, p, t, { x: h.x + (p.i ? 2 : -2) * q, z: h.z + 2 * q }, null); if (b) { b.hp = this.maxHp(b); this.finished(b); } } }
      for (const p of this.players) { const s = this.world.starts[p.i]; for (const t of T) { const c = UNITS[t].cls; if (p.i && t === 'pretre') continue; this.poseEssai(t, p.i, s.x, c === 'nav' ? n * 0.27 : s.z + 14); } }
      for (const p of this.players) { let k = 0; for (const u of [...this.units.values()]) if (u.o === p.i && u.t === 'colon' && k++) { this.units.delete(u.id); p.pop -= UD(u).pop ?? 1; } } E.dot = 1; // un seul exemplaire de chaque unité, villageois compris ; les appareils ennemis sont les cibles volantes ci-dessous
      const C = (E.cibles = []); for (const u of this.units.values()) { if (u.o !== 1) { if (u.t !== 'colon') u.repos = [u.x, u.z]; continue; } u.poste = [u.x, u.z]; if (UNITS[u.t].nb) u.calme = 1e9; C.push({ id: u.id, t: u.t, x: u.x, z: u.z }); }
      for (const b of this.blds.values()) if (b.o === 1) C.push({ id: b.id, t: b.t, b: 1, x: b.i, z: b.j });
      ['aeronef', 'drone', 'chasseur', 'cargo'].filter((t) => UNITS[t].era <= e0).forEach((t, k) => { const s = this.world.starts[1], u = this.addUnit(t, 1, s.x, s.z - 9 + k * 6); u.rond = k; C.push({ id: u.id, t, x: u.x, z: u.z, rond: k }); }); // cibles volantes, pour les missiles antiaériens
      this.ev = [];
    },
    tick() {
      if (this.o.essai) { const p = this.players[0]; for (const k of TOUTES) p[k] = ESSAI.stock; p.cap = this.popMax(); if (this.tickN % 20 === 0) this.releveEssai(); }
      return tick.call(this);
    },
    releveEssai() { // les cibles détruites reviennent à leur place
      for (const c of this.players[1].cibles || []) { const e = c.b ? this.blds.get(c.id) : this.units.get(c.id); if (e && e.o === 1) continue; if (!c.fin) { c.fin = this.t + (c.b ? ESSAI.rebati : ESSAI.retour); continue; } if (this.t < c.fin) continue;
        if (c.b) { if (!this.canPlace(c.t, 1, c.x, c.z)) continue; c.id = this.addBuilding(c.t, 1, c.x, c.z, true).id; } else { const u = c.rond === undefined ? this.poseEssai(c.t, 1, c.x, c.z) : this.addUnit(c.t, 1, c.x, c.z); if (!u) continue; if (c.rond === undefined) { u.poste = [c.x, c.z]; if (UNITS[c.t].nb) u.calme = 1e9; } else u.rond = c.rond; c.id = u.id; } c.fin = 0; }
    },
    portEssai(u, d = UD(u)) { return Math.max(this.stats(u).range, d.mis || 0) + 1; },
    tickUnit(u) {
      if (this.o.essai && u.o === 1 && u.hp > 0) { const o = u.ord, d = UD(u);
        if (d.cls === 'air') { if (o.k === 'atk' || o.k === 'amove') this.set(u, { k: 'idle' }); if (u.rond !== undefined && u.ord.k === 'idle' && !u.gar) { const s = this.world.starts[1], q = (u.tour = ((u.tour ?? u.rond) + 1) % 4); this.set(u, { k: 'move', x: s.x + [-2, 16, 16, -2][q], z: s.z + [-11, -11, 9, 9][q] }); } }
        else if (o.k === 'atk' || o.k === 'amove') { const e = this.get(o.id); if (!e || !e.u || !riposte(this) || this.dist(u, e) > this.portEssai(u, d)) this.set(u, { k: 'idle' }); } // il tire de sa place, sans jamais poursuivre
        else if (o.k === 'idle' && u.poste && (this.tickN + u.id) % 60 === 0 && MM.hypot(u.x - u.poste[0], u.z - u.poste[1]) > 1.5) this.set(u, { k: 'move', x: u.poste[0], z: u.poste[1] }); }
      if (this.o.essai && u.o === 0 && u.fq && u.fq[0]) u.fq[0].t += TICK * (ESSAI.vite - 1);
      if (this.o.essai && UNITS[u.t].nb) { const r = tickUnit.call(this, u); if (u.pont && !u.seul) { u.seul = 1; for (const j of u.pont.splice(1)) this.players[u.o].pop -= UD(j).pop ?? 1; } if (u.o === 1) u.neuf = 0; return r; } // un seul avion sur le pont au départ
      return tickUnit.call(this, u);
    },
    tickBuilding(b) {
      if (this.o.essai) {
        if (b.o === 1) { if (BUILDINGS[b.t].atk && !riposte(this)) b.cd = Math.max(b.cd, 0.1); }
        else if (b.p < 1) { const mx = this.maxHp(b); b.p = Math.min(1, b.p + TICK / 2.5); b.hp = Math.max(b.hp, mx * b.p); if (b.p >= 1) { b.hp = mx; this.finished(b); this.ev.push({ k: 'built', o: b.o, t: b.t, id: b.id, x: b.x, z: b.z }); } return; } // un chantier s'achève seul
        else if (b.q[0]) b.q[0].t += TICK * (ESSAI.vite - 1);
      }
      return tickBuilding.call(this, b);
    },
    findEnemy(u, r, d, st) { if (this.o.essai && u.repos) { if (MM.hypot(u.x - u.repos[0], u.z - u.repos[1]) < 1.5) return null; u.repos = null; } // le matériel du départ ne tire pas tant qu'on ne l'a pas déplacé ou lancé
      if (!this.o.essai || u.o !== 1) return findEnemy.call(this, u, r, d, st); if (!riposte(this) || (u.u && UD(u).cls === 'air')) return null; const e = findEnemy.call(this, u, u.u ? Math.min(r, this.portEssai(u)) : r, d, st); return e && e.u ? e : null; },
    damage(src, e, ...a) { if (this.o.essai && src && src.o === 0 && e && e.o === 1) this.players[1].tire = this.t; return damage.call(this, src, e, ...a); },
    checkEnd() { if (!this.o.essai) return checkEnd.call(this); this.inbox.length = 0; }, // ni victoire ni défaite
    courant(o) { const r = courant.call(this, o); if (this.o.essai) r[1] += 200; return r; },
    manque(p) { return this.o.essai && ERAS[p.era + 1] ? '' : manque.call(this, p); },
  });
}
/* ---------- écran de réglage, ouvert depuis l'accueil ---------- */
ESSAI.saine = (c) => { const q = c.essai || {}, L = PEUPLES.filter((f) => f !== c.f); return (c.essai = { f: L.includes(q.f) ? q.f : L[0], era: ERAS[q.era] ? +q.era : ERA_MAX, rip: q.rip === 0 ? 0 : 1, fog: q.fog === 0 ? 0 : 2 }); };
ESSAI.menu = () => {
  const c = G.cfg, q = ESSAI.saine(c), noms = (L) => L.map((f) => [f, FACTIONS[f].name]);
  const b = UI.modal('<h2>Terrain d’essai</h2><p>Un exemplaire de chaque matériel t’attend, tes réserves restent pleines et tout se construit en quelques secondes. L’ennemi est tout près et n’attaque jamais. Ce que tu détruis revient au bout d’un moment.</p>'
    + UI.ligne('Ton pays', 'data-k="moi"', noms(PEUPLES), c.f) + UI.ligne('Pays ennemi', 'data-k="f"', noms(PEUPLES.filter((f) => f !== c.f)), q.f) + UI.ligne('Époque', 'data-k="era"', ERAS.map((e, i) => [i, e.short]), q.era)
    + UI.ligne('L’ennemi riposte', 'data-k="rip"', [[1, 'Oui'], [0, 'Non']], q.rip) + UI.ligne('Carte', 'data-k="fog"', [[2, 'Tout visible'], [0, 'À explorer']], q.fog)
    + '<p class="sm">L’essai n’est pas sauvegardé. Ta partie en cours n’est pas touchée.</p><button class="btn go" data-go>Commencer l’essai</button><button class="btn" data-x>Annuler</button>', () => { UI.close(); G.majHome(); });
  b.onclick = (e) => { const t = e.target.closest('button'); if (!t) return; Snd.start(); Snd.play('tap'); const d = t.dataset; if ('x' in d) return UI.escape(); if ('go' in d) { UI.close(); return G.lanceEssai(); }
    if (d.k === 'moi') c.f = d.v; else q[d.k] = d.k === 'f' ? d.v : +d.v; ESSAI.saine(c); G.store('cfg', c); ESSAI.menu(); };
};
