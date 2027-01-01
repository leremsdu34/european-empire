/* European Empire — missiles de croisière achetés un à un : boutons du panneau ; annonce d'une attaque aérienne. À charger après ui. */
'use strict';
{
  const U = UI, actions = U.actions;
  Object.assign(U, {
    actions(E) {
      const a = actions.call(this, E), S = this.S, p = this.me, L = S.armes2 && E[0] && E[0].u ? E.filter((u) => u.o === S.human && S.croiseur(u)) : []; if (!L.length) return a; const i = a.findIndex((q) => q.svg === 'missile' && /^crois/.test(q.id)); if (i < 0) return a;
      const t = a[i], n = L.reduce((s, u) => s + S.missiles(u), 0), total = S.arsenalMissiles(S.human), c = S.prixMissile(), libres = L.filter((u) => !(u.mt > S.t) && S.missiles(u) < MISSILE.bord).sort((x, y) => S.missiles(x) - S.missiles(y)), cours = L.filter((u) => u.mt > S.t), at = cours.length ? Math.ceil(Math.min(...cours.map((u) => u.mt - S.t))) : 0;
      t.nb = n; t.desc = 'Touche ensuite un lieu ou un bâtiment à terre, jusqu’à ' + S.rayonCrois() + ' cases, même par la mini-carte. ' + (n > 1 ? n + ' missiles prêts' : n ? 'Un missile prêt' : 'Aucun missile prêt') + '. Chaque tir en consomme un.'; if (!n) { t.label = 'Missile'; t.id = 'crois0'; t.off = at ? 'Missile en préparation : ' + at + ' s' : 'Plus de missile : achètes-en un'; }
      const plein = total >= MISSILE.total;
      a.splice(i + 1, 0, { id: 'armer' + (libres.length || !at ? '' : at), svg: 'missile', label: libres.length || !at ? '+1 missile' : 'Prêt dans ' + at + ' s', cost: c, hot: !n && !!libres.length, off: plein ? MISSILE.total + ' missiles de croisière au plus pour tout le pays' : !libres.length && (at ? 'Missile en préparation : ' + at + ' s' : MISSILE.bord + ' missiles au plus par lanceur'), name: 'Acheter un missile de croisière', desc: 'Prêt en ' + MISSILE.T + ' secondes. ' + MISSILE.bord + ' au plus par lanceur, ' + MISSILE.total + ' pour tout le pays (tu en as ' + total + '). Un missile abat une tour ou ravage un bâtiment.', fn: () => this.res(this.tente(c, 'armer', libres[0].id), c, 'Impossible pour l’instant') }); return a;
    },
    raid(e) { // des avions ennemis viennent de décoller
      const S = this.S; if (e.v !== S.human) return; Snd.play('alarm'); this.toast('Alerte aérienne : ' + leaderOf(S.players[e.o]).court + ' envoie ' + (e.n > 1 ? e.n + ' appareils' : 'un appareil') + ' contre toi', 'bad');
    },
  });
}
