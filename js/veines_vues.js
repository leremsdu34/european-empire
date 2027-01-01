/* European Empire — veines profondes, côté écran : emplacement et mine de pierre, annonce. Aucune règle ici. À charger après gisements_vues, avant main. */
'use strict';
SITE_TEINTE.stone = [0xc9ccca, 0x7f7f7b, 0xe6e7e2]; MINERAI.pierre = [0xbfc3c2, 0x8d8f8c, 0xe2e4df]; FOND_C.minepierre = MINERAI.pierre; GISE.stone = '#dfe5ea';
MODELS.minepierre = function (g, S, e, T, v, mask) { // carrière : front de taille gris, blocs sciés, grue
  if (mask === 5) { mineFond(g, 'minepierre', e, T); for (const [x, y, z] of [[-0.02, 0, 0.78], [0.2, 0, 0.82], [0.08, 0.15, 0.8]]) g.box(0.2, 0.14, 0.15, x, y + 0.02, z, 0xdcdfda, { m: 'stone' }); return; }
  const C = MINERAI.pierre, c = 0x4b565c; pad(g, 2, e, 0x8d8a82); for (const [r, h] of [[0.95, 0.46], [0.8, 0.9], [0.6, 1.28]]) for (let i = 0; i < 9; i++) { const a = Math.PI + ((i + 0.5) / 9) * Math.PI; g.box(0.34, h, 0.36, Math.cos(a) * r * 0.9, 0, -0.05 + Math.sin(a) * r * 0.86, C[i % 3], { m: 'rock', ry: -a + Math.PI / 2 }); }
  for (const [x, y, z] of [[0.5, 0, 0.5], [0.76, 0, 0.5], [0.62, 0.2, 0.5], [0.5, 0, 0.76], [0.76, 0, 0.76]]) g.box(0.24, 0.2, 0.22, x, y, z, C[2], { m: 'stone' }); g.box(0.22, 1.5, 0.22, -0.55, 0, 0.35, c, { m: 'steel', taper: 0.7 }); g.limb(-0.55, 1.5, 0.35, 0.45, 1.75, 0.45, 0.045, 0.03, 0xe2a51d, { seg: 6, m: 'steel' }); g.limb(0.42, 1.72, 0.45, 0.42, 0.75, 0.45, 0.01, 0.01, 0x26282a, { seg: 4 }); g.box(0.2, 0.18, 0.2, 0.42, 0.58, 0.45, C[2], { m: 'stone' });
  railsM(g, 0, -0.1, 0.9); wagonnet(g, 0, 0.5, 0, 0xc9ccca); g.flag(-0.88, 0, 0.88, 1.5, T, { w: 0.42 });
};
{
  const U = UI, avant = {}; for (const k of ['actions', 'startPlace']) avant[k] = U[k];
  Object.assign(U, {
    startPlace(t) { if (t === 'minepierre') { const S = this.S; if (S.can(this.me, S.cost(this.me, 'b', t)) && !S.world.sites.some((s) => s.cle === 'stone' && this.peut(t, s.i, s.j))) { this.finPose(); this.toast(this.me.tech.foragemine === 2 ? 'Aucune zone de pierre libre explorée : envoie ton éclaireur' : 'Développe d’abord les Mines profondes au dépôt de minerai', 'bad'); Snd.play('no'); return; } } return avant.startPlace.call(this, t); },
    actions(E) {
      const a = avant.actions.call(this, E), S = this.S, p = this.me; if (!S.veineux || this.tab || !E.length || !E.every((u) => u.u && u.o === S.human && u.t === 'colon') || p.era < 5 || a.some((q) => q.id === 'bminepierre')) return a;
      const i = a.findIndex((q) => q.id === 'bmineor'); if (i >= 0) a.splice(i + 1, 0, this.fiche('minepierre')); return a;
    },
  });
  const R = Renderer.prototype, evt = R.event; R.event = function (e) {
    if (e.k === 'veines') { if (e.o === this.S.human && (typeof G === 'undefined' || G.state === 'play')) { Snd.play('done'); const L = []; if (e.gold) L.push('d’or'); if (e.stone) L.push('de pierre'); UI.toast('Mines profondes : tes zones ' + L.join(' et ') + ' sont prêtes pour des mines. Touche ici', 'good', { x: e.x, z: e.z }); UI.sig = ''; } return; } return evt.call(this, e);
  };
}
