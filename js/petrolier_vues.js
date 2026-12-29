/* European Empire — pétroliers, partie écran : dessin du navire, boutons, messages. À charger après profondeur_vues. */
'use strict';
FLOTTE.navpetrole = { _: { 7: (g, S, f, e) => petrolier7(g, S, f, e) } }; HNAV.navpetrole = [2.35, 2.05];
function petrolier7(g, S, f, e) { // long pont bas couvert de tuyaux, château à l'arrière, tour de forage au milieu
  const L = 4.1, W = 0.98, n = new Nef(g, acier(S, { L, W, H: 0.27, T: 0.22, av: 0.12, ar: 0.05, eH: 4, rav: 0.1, pav: 3.6, tr: 0.62, b: [[0, 0.45, 0x8a3428, 'plain'], [0.45, 1, 0x22262b]], colP: 0x8d4a38, mP: 'steel' })), zA = -L * 0.35, J = 0xe0a52c, T = 0xb9bcb8, y = (z) => n.y(z);
  n.cabine(zA, 0.72, 0.46, 0.3, { col: 0xecece6, m: 'concrete', toit: 0xd0d0cc, vit: 1 }); g.box(0.92, 0.06, 0.14, 0, y(zA) + 0.42, zA + 0.08, 0xecece6, { m: 'concrete' }); n.radar(0, y(zA) + 0.5, zA, 1); n.cheminee(zA - 0.3, 0.08, 0.4, 0x22262b, { b: J });
  for (const s of [-1, 0, 1]) g.limb(s * 0.1, y(0) + 0.07, zA + 0.24, s * 0.1, y(1) + 0.07, L * 0.34, 0.022, 0.022, s ? T : J, { m: 'steel', seg: 6 }); // tuyaux de pont
  for (const z of [-0.72, -0.36, 0.72, 1.06, 1.38]) { g.box(0.7, 0.025, 0.04, 0, y(z) + 0.03, z, T, { m: 'steel' }); for (const s of [-1, 1]) g.box(0.16, 0.05, 0.16, s * 0.27, y(z) + 0.01, z + 0.15, 0x9c5340, { m: 'steel' }); }
  { const z = 0.18, b = y(z), h = 1.25, r = 0.24, q = 0.07; g.box(0.66, 0.09, 0.62, 0, b, z, 0x6d7478, { m: 'steel' }); // tour de forage
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], pt = (c, k) => { const d = r + (q - r) * k; return [c[0] * d, b + 0.09 + h * k, z + c[1] * d]; };
    for (let i = 0; i < 4; i++) { const c = C[i], d = C[(i + 1) % 4]; g.limb(...pt(c, 0), ...pt(c, 1), 0.018, 0.013, J, { m: 'steel', seg: 4 }); for (let k = 0; k < 4; k++) { g.limb(...pt(c, k / 4), ...pt(d, (k + 1) / 4), 0.009, 0.009, J, { m: 'steel', seg: 3 }); g.limb(...pt(c, (k + 1) / 4), ...pt(d, (k + 1) / 4), 0.009, 0.009, J, { m: 'steel', seg: 3 }); } }
    g.box(0.2, 0.06, 0.2, 0, b + 0.09 + h, z, 0xc23b2a, { m: 'steel' }); g.limb(0, b + 0.05, z, 0, b + h, z, 0.016, 0.016, 0x4a4f52, { m: 'steel', seg: 5 }); }
  for (const s of [-1, 1]) g.limb(s * 0.3, y(0.6), 0.56, s * 0.34, y(0.6) + 0.42, 0.86, 0.02, 0.014, 0xc23b2a, { m: 'steel', seg: 4 }); // grues de tuyaux
  n.equipage([[0.3, -0.5], [-0.3, 0.95]], [0xd9702a, 0xd9702a]); n.pavillon(-L / 2 + 0.04, 0.64, f, e, 1.1); n.flamme(zA, y(zA) + 0.8, 0.36); return n;
}
const petroliers = (S) => [...S.units.values()].filter((u) => u.o === S.human && u.t === 'navpetrole');
const finDuLarge = (S, zone) => (S.world.sites.some((s) => s.mer && S.world.nzoneAt(s.x, s.z) === zone) ? 'Tous les gisements de cette mer sont trouvés. Envoie un pétrolier y monter tes plateformes' : 'Pas de pétrole dans cette mer. Essaie un port sur une autre rive');
{
  const U = UI, avant = U.actions; const evt = Renderer.prototype.event;
  const son = U.sondage; U.sondage = function (e) { if (e.seul && !e.n) return; return son.call(this, e); }; // un pétrolier qui cherche seul ne parle que s'il trouve
  U.actions = function (E) {
    let a = avant.call(this, E); const S = this.S, p = this.me, e = E[0]; if (!e || !S.petr) return a; if (!S.large || !S.aDuLarge()) return a.filter((q) => q.id !== 'unavpetrole');
    if (e.u) { const M = E.filter((u) => u.o === S.human); if (!M.length || !M.every(estNavire)) return a; a = a.filter((q) => q.id !== 'sonde'); if (!M.every((u) => u.t === 'navpetrole')) return a;
      const zone = S.world.nzoneAt(e.x, e.z), plus = !S.resteAuLarge(S.human, zone), seul = M.some((u) => u.ord.k === 'prospecte' && u.ord.seul); if (!plus) a.unshift({ id: 'chercher', svg: 'petrole', label: 'Chercher seul', on: seul, hot: !seul, name: 'Chercher seul', desc: 'Le pétrolier sonde la mer de proche en proche, jusqu’à trouver tous les gisements au large.', fn: () => { const r = G.fait('chercher', M.map((u) => u.id)) ?? 'ok'; if (r === 'ok') { Snd.play('order'); this.toast('Le pétrolier cherche au large', 'non'); } this.sig = ''; this.panel(); } }, { ...this.boutonSonde(M, 1), label: 'Sonder ici', hot: false, desc: 'Touche ensuite la mer : le pétrolier va sonder cet endroit et montre les gisements proches.' }); if (S.offMer) { const f = this.fiche('plateforme'), l = S.sitesLibres(S.human, zone).length; f.off = f.off === 'Il faut un port' ? false : f.off; if (!l && !f.off) f.off = 'Aucun gisement libre découvert dans cette mer'; f.hot = l > 0; f.nb = l || undefined; a.unshift(f); } return a; }
    if (S.offMer && (e.t === 'port' || e.t === 'plateforme')) a = a.filter((q) => q.id !== 'bplateforme');
    if (S.offMer && e.t === 'plateforme' && e.o === S.human && e.p < 1) { const L = petroliers(S); a.unshift({ id: 'chantier' + L.length, img: G.R.icons.u_navpetrole, label: 'Appeler un pétrolier', hot: !S.enChantier(e), off: !L.length && 'Forme d’abord un pétrolier au port', name: 'Appeler un pétrolier', desc: 'Le pétrolier le plus proche vient monter la plateforme.', fn: () => { const u = L.sort((x, y) => Math.hypot(x.x - e.x, x.z - e.z) - Math.hypot(y.x - e.x, y.z - e.z))[0]; if ((G.fait('monterMer', [u.id], e.id) ?? 'ok') === 'ok') { Snd.play('order'); this.toast('Un pétrolier part monter la plateforme', 'non'); } } }); return a; }
    if (e.t === 'port' && e.o === S.human && p.era >= 7 && e.p >= 1 && !S.resteAuLarge(S.human, S.zonePort(e)) && !(S.offMer && S.sitesLibres(S.human, S.zonePort(e)).length)) { const m = finDuLarge(S, S.zonePort(e)); for (const x of a) if ((x.id === 'unavpetrole' || x.id === 'toffshore') && !x.off) x.off = m; }
    if (e.t === 'port' && e.o === S.human && p.tech.offshore !== 2) { const q = a.find((x) => x.id === 'unavpetrole'); if (q && !q.off) q.off = p.tech.offshore === 1 ? 'Recherche « Prospection en mer » en cours' : 'Recherche d’abord « Prospection en mer » dans ce port'; } return a;
  };
  const commence = U.startPlace, touche = U.tap;
  U.startPlace = function (t) { // la plateforme se pose depuis un pétrolier
    const S = this.S; if (t !== 'plateforme' || !S.offMer) return commence.call(this, t); if (!this.mine().some((u) => u.t === 'navpetrole')) { this.finPose(); this.toast('Choisis un pétrolier : lui seul monte les plateformes', 'bad'); Snd.play('no'); return; }
    const r = commence.call(this, t); if (this.mode?.k === 'place') { this.mode.txt = 'Le pétrolier ira sur place et la montera'; this.ghost(); } return r;
  };
  U.tap = function (x, y, dbl, right) { // pétrolier choisi : toucher un gisement libre ou un chantier
    const S = this.S, M = this.mine(); if (S.offMer && !this.mode && M.length && M.every((u) => u.t === 'navpetrole')) {
      const h = G.R.pick(x, y, right === undefined ? 32 : 18), e = h.e; if (e && !e.u && e.t === 'plateforme' && e.o === S.human && e.p < 1) { G.fait('monterMer', M.map((u) => u.id), e.id); G.R.marks.push({ x: e.x, z: e.z, c: 0x57e0c8, t: 0 }); Snd.play('order'); return; }
      if (!e) { const g = G.R.ground3(x, y), s = S.world.siteEn(Math.floor(g.x), Math.floor(g.z)); if (s && s.mer && S.connu(s) && !S.world.occ[s.j * S.n + s.i]) { this.startPlace('plateforme'); if (this.mode?.k === 'place') { this.mode.cells = [{ i: s.i, j: s.j }]; this.ghost(); } return; } }
    } return touche.call(this, x, y, dbl, right);
  };
  Renderer.prototype.event = function (e) {
    if (e.k === 'finlarge' && e.o === this.S.human && (typeof G === 'undefined' || G.state === 'play')) UI.toast(e.reste ? 'Toute la mer accessible est sondée' : finDuLarge(this.S, this.S.world.nzoneAt(e.x, e.z)), 'good', e); return evt.call(this, e);
  };
}
