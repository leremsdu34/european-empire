/* European Empire — missile à longue portée : boutons, zone de tir, annonces. À charger après ui, armes_vues, savoirs_vues et ailes_vues. */
'use strict';
{
  const U = UI, avant = { actions: U.actions, vise2: U.vise2 };
  Object.assign(U, {
    actions(E) {
      const a = avant.actions.call(this, E), S = this.S, L = S.longOk && E[0] && E[0].u ? E.filter((u) => u.o === S.human && S.tireurLong(u)) : []; if (!L.length || S.over !== null) return a;
      const n = L.reduce((s, u) => s + S.missilesLong(u), 0), total = S.stockLong(S.human), c = S.prixLong(), R = S.rayonLong(), libres = L.filter((u) => !(u.lt > S.t) && !S.missilesLong(u)), cours = L.filter((u) => u.lt > S.t), at = cours.length ? Math.ceil(Math.min(...cours.map((u) => u.lt - S.t))) : 0, on = this.mode?.k === 'longue', bloc = S.sansMissile(this.me) && 'Savoir requis : « ' + TECHS[VERROU_MISSILE].name + ' », à l’université';
      const B = [{ id: 'longue' + n, svg: 'missile', label: 'Longue portée', on, nb: n, hot: n > 0, off: !n && (at ? 'Missile en préparation : ' + at + ' s' : 'Plus de missile à longue portée : achètes-en un'), name: 'Missile à longue portée', desc: 'Touche ensuite un lieu ou un bâtiment à terre, jusqu’à ' + R + ' cases, même par la mini-carte. Ravage tout autour. Les batteries antiaériennes de missiles ennemies peuvent l’arrêter en vol.', fn: () => { if (on) { this.mode = null; return; } this.mode = { k: 'longue' }; this.toast('Touche la cible à terre, dans le grand cercle ou sur la mini-carte', 'non'); } },
        { id: 'alongue' + (libres.length || !at ? '' : at), svg: 'missile', label: libres.length || !at ? '+1 longue' : 'Prêt dans ' + at + ' s', cost: c, hot: !n && !!libres.length && !bloc && total < LONGUE.total, off: bloc || (total >= LONGUE.total ? LONGUE.total + ' missiles à longue portée au plus pour tout le pays' : !libres.length && (at ? 'Missile en préparation : ' + at + ' s' : 'Un seul missile à longue portée par lanceur')), name: 'Acheter un missile à longue portée', desc: 'Prêt en ' + LONGUE.T + ' secondes. Un par lanceur, ' + LONGUE.total + ' au plus pour tout le pays (tu en as ' + total + ').', fn: () => this.res(this.tente(c, 'armerLong', libres[0].id), c, 'Impossible pour l’instant') }];
      const i = a.findIndex((q) => /^armer/.test(q.id)); a.splice(i < 0 ? 0 : i + 1, 0, ...B); return a;
    },
    vise2(g, e) {
      const S = this.S; if (!this.mode || this.mode.k !== 'longue') return avant.vise2.call(this, g, e);
      const L = this.mine().filter((u) => S.tireurLong(u) && S.missilesLong(u)); if (!L.length) { this.mode = null; return; }
      if (e && !S.foe(e.o, S.human)) e = null; if (e && (estNavire(e) || (e.u && UD(e).cls === 'air'))) { Snd.play('no'); return this.toast('Ce missile vise la terre', 'bad'); }
      const k = S.n - 1, c = e || g; if (!e && S.world.water[Math.floor(clamp(g.z, 0, k)) * S.n + Math.floor(clamp(g.x, 0, k))]) { Snd.play('no'); return this.toast('Ce missile vise la terre', 'bad'); }
      const d = (u) => Math.hypot(u.x - c.x, u.z - c.z), u = L.reduce((a, b) => (d(b) < d(a) ? b : a)); if (d(u) > S.rayonLong()) { Snd.play('no'); return this.toast('Trop loin : ' + S.rayonLong() + ' cases au plus', 'bad'); } // un seul part à la fois : il est trop cher pour un tir groupé par mégarde
      G.fait('tirLong', u.id, c.x, c.z, e ? e.id : 0); G.R.marks.push({ x: c.x, z: c.z, c: 0xff3a1c, t: 0, r: 2 }); Snd.play('order'); this.mode = null; this.sig = ''; this.panel(); this.toast('Missile à longue portée lancé', 'non');
    },
    missile(e) { // annonces
      const S = this.S, H = S.human, nom = (i) => leaderOf(S.players[i]).court; if (!(H >= 0)) return;
      if (e.f === 'tir') { if (e.v === H && e.o !== H) { Snd.play('alarm'); this.toast('Missile à longue portée en approche, tiré par ' + nom(e.o) + ' !', 'bad', e); } return; }
      const q = e.lg ? 'Missile à longue portée' : 'Missile de croisière'; if (e.v === H) this.toast(q + ' ennemi arrêté en vol par ta défense', 'good', e); else if (e.o === H) this.toast(q + ' arrêté par la défense de ' + nom(e.v), 'bad', e);
    },
  });
  const zones = portees; portees = function (S, e) { const L = zones(S, e); return e.u && e.o === S.human && UI.mode?.k === 'longue' && S.tireurLong(e) ? [...L, ['crois', S.rayonLong()]] : L; };
  const texte = texteArme; texteArme = function (S, e) { return texte(S, e) + (S.longOk && (e.u ? S.tireurLong(e) : false) ? ', missile à longue portée : ' + S.rayonLong() + ' cases' : S.longOk && S.chanceParade(e, { lg: 1 }) ? ', peut arrêter un missile en vol' : ''); };
}
