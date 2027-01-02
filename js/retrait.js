/* European Empire — quitter le combat : des troupes au contact à qui le joueur montre un autre endroit s'y rendent, même en mode « Assaut » (parties v >= V_RETRAIT ; partie solo plus ancienne reprise : o.sre).
   Avant, en assaut, une troupe qui voyait un ennemi l'attaquait au lieu de partir : au contact, elle ne partait donc jamais.
   ord.dg : ordre de retrait, on marche sans se battre jusqu'à être hors de vue de l'ennemi, ou arrivé. u.rp : après l'arrivée, on tient sa place jusqu'à cette date, sans repartir à la poursuite.
   Seuls les ordres du joueur passent par ici, jamais ceux de l'ordinateur. À charger après escorte_ordres. */
'use strict';
const V_RETRAIT = 58;
const RETRAIT = { calme: 8, essais: 6, lieu: 7, pousse: 0.4 }; // secondes sans poursuite après l'arrivée ; départs retentés dans la cohue ; rayon où l'ennemi fait d'un lieu un but d'assaut ; part de la bousculade subie en se retirant
{
  const P = Sim.prototype, { tickUnit, separate, findEnemy, set } = P, MARCHE = { move: 1, amove: 1, rdv: 1 };
  Object.defineProperty(P, 'retraitOk', { get() { return this.o.v >= V_RETRAIT || !!this.o.sre; } });
  Object.assign(P, {
    /* u, envoyée en (x, z), doit-elle cesser le combat pour y aller ? */
    seRetire(u, x, z) {
      const o = u.ord, d = UD(u); if (u.gar || u.sol || d.cls === 'work' || (!d.atk && !d.heal)) return false; if (o.dg) return true; const bat = o.k === 'atk' || o.k === 'converti' || !!u.sub, v = o.k === 'atk' ? this.get(o.id) : u.sub ? this.get(u.sub) : null;
      const e = v && this.hostile(u.o, v) ? v : d.atk ? this.findEnemy(u, d.los * 0.95, d) : null; if (!e) return bat && !!d.heal;
      const a = x - u.x, b = z - u.z, p = e.x - u.x, q = e.z - u.z, l = MM.hypot(a, b) * MM.hypot(p, q); if (!l || a * p + b * q < l * 0.5) return true; // il s'en éloigne, ou passe au large
      if (!bat || MM.hypot(p, q) > d.los) return false; let libre = true; this.near(x, z, RETRAIT.lieu, (c) => { if (libre && this.vise(u.o, c) && c.hp > 0 && MM.hypot(c.x - x, c.z - z) < RETRAIT.lieu) libre = false; }); // il se bat et le lieu est derrière l'ennemi : si personne n'y est, on passe ; sinon c'est un assaut
      if (libre) for (const c of this.blds.values()) if (this.vise(u.o, c) && this.dist({ x, z }, c) < RETRAIT.lieu) { libre = false; break; } return libre;
    },
    retirer(us, x, z, donne) { // donne : l'ordre de marche ordinaire ; on marque ensuite ceux qui rompent le combat
      const L = us.filter((u) => this.seRetire(u, x, z)).map((u) => [u, u.ord]), r = donne(); for (const [u, o] of L) { u.rp = 0; if (u.ord !== o && MARCHE[u.ord.k]) { u.ord.dg = 1; u.act = 0; } } return r;
    },
    tickUnit(u) {
      const o = u.ord; if (!o.dg || u.hp <= 0 || !MARCHE[o.k]) return tickUnit.call(this, u);
      const k = o.k, n = u.next; if (k === 'rdv' && o.la) { delete o.dg; return tickUnit.call(this, u); }
      if (k !== 'move' && (this.tickN + u.id) % 10 === 0) { const d = UD(u); if (!(d.atk && this.findEnemy(u, d.los * 0.95 + 1, d))) { delete o.dg; u.path = null; return tickUnit.call(this, u); } } // hors de vue : il reprend sa marche ordinaire
      u.next = null; u.sub = 0; o.k = 'move'; tickUnit.call(this, u); o.k = k; if (u.ord === o) { u.next = n; return; }
      if (u.ord.k !== 'idle' || u.hp <= 0) { u.next = u.next || n; return; } u.next = n; // arrivé, ou arrêté par la cohue
      if (MM.hypot(u.x - o.x, u.z - o.z) > 2.5 && (o.dn = (o.dn || 0) + 1) <= RETRAIT.essais) { u.ord = o; u.path = null; u.fail = 0; u.stuck = 0; return; }
      if (k === 'rdv') { delete o.dg; u.ord = o; u.path = null; return; } if (n && n.length) return this.done(u); u.rp = this.t + RETRAIT.calme;
    },
    separate(u) { if (!u.ord.dg || !u.mv) return separate.call(this, u); const x = u.x, z = u.z; separate.call(this, u); u.x = x + (u.x - x) * RETRAIT.pousse; u.z = z + (u.z - z) * RETRAIT.pousse; },
    findEnemy(u, r, d, st) { if (u.rp > this.t && u.ord.k === 'idle') { st = st || this.stats(u); r = Math.min(r, st.range + 1.5); } return st ? findEnemy.call(this, u, r, d, st) : findEnemy.call(this, u, r, d); },
    set(u, ord) { if (ord.auto && u.rp > this.t && u.ord.k === 'idle') { const e = this.get(ord.id); if (e && this.dist(u, e) > this.stats(u).range + 1.5) return; } return set.call(this, u, ord); }, // touché de loin juste après le retrait : il ne repart pas au combat
  });
  const { aller, placer, assaillir } = ORDRES;
  ORDRES.aller = (S, o, ids, ord, file) => (S.retraitOk && !file && ord && (ord.k === 'move' || ord.k === 'amove') && nombre(ord.x) && nombre(ord.z) ? S.retirer(miens(S, o, ids), ord.x, ord.z, () => aller(S, o, ids, ord, file)) : aller(S, o, ids, ord, file));
  ORDRES.placer = (S, o, ids, x, z, a, assaut, file) => (S.retraitOk && !file && nombre(x) && nombre(z) ? S.retirer(miens(S, o, ids), x, z, () => placer(S, o, ids, x, z, a, assaut, file)) : placer(S, o, ids, x, z, a, assaut, file));
  ORDRES.assaillir = (S, o, ids, x, z, id) => (S.retraitOk && nombre(x) && nombre(z) ? S.retirer(miens(S, o, ids), x, z, () => assaillir(S, o, ids, x, z, id)) : assaillir(S, o, ids, x, z, id)); // rejoindre le rassemblement d'une autre attaque
  const load = Sim.load; Sim.load = function (...a) { const S = load.apply(this, a); if (S && S.o.v < V_RETRAIT) S.o.sre = 1; return S; }; // sauvegardes solo
}
