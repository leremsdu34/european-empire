/* European Empire — pétrole facile, partie écran : prospecter en un seul geste, gisements apparus en cours de partie. À charger après petrolier_vues et menus, avant main. */
'use strict';
{
  const U = UI, avant = { boutonSonde: U.boutonSonde, actions: U.actions, sondage: U.sondage };
  const FINI = 'Tout le pétrole de ton pays est déjà trouvé';
  Object.assign(U, {
    prospecte(ids) { const r = G.fait('prospecterSeul', ids) ?? 'ok'; if (r === 'ok') { Snd.play('order'); this.toast('Un villageois part chercher du pétrole', 'non'); } else { Snd.play('no'); this.toast(r === 'vide' ? FINI : 'Aucun villageois disponible', 'bad'); } this.sig = ''; this.panel(); },
    boutonSonde(E, mer) {
      const S = this.S; if (!S.facile || mer) return avant.boutonSonde.call(this, E, mer); const L = E.filter((u) => u.u && u.t === 'colon'), va = [...S.units.values()].filter((u) => u.o === S.human && u.ord.k === 'prospecte' && u.t === 'colon').length, libre = S.petroleDe(S.human).some((s) => S.connu(s) && !S.world.occ[s.j * S.n + s.i]);
      return { id: 'sonde', svg: 'petrole', label: 'Prospecter', on: va > 0, hot: !libre && !va, off: !S.resteAChercher(S.human) && FINI, name: 'Prospecter', desc: 'Un villageois part tout seul chercher du pétrole près de ton centre et trouve un gisement à chaque fois. Rien à choisir sur la carte.', fn: () => this.prospecte(L.map((u) => u.id)) };
    },
    actions(E) {
      let a = avant.actions.call(this, E); const S = this.S, e = E[0]; if (!e || !S.facile || e.o !== S.human) return a;
      if (e.u && E.every((u) => u.t === 'navpetrole')) {
        const zone = S.world.nzoneAt(e.x, e.z), va = E.some((u) => u.ord.k === 'prospecte'), reste = S.peutChercher(S.human, zone), libre = S.sitesLibres(S.human, zone).length; a = a.filter((q) => q.id !== 'sonde' && q.id !== 'chercher'); // toujours là, même quand il n'y a plus rien à trouver
        a.unshift({ id: 'chercher', svg: 'petrole', label: 'Prospecter', on: va, hot: reste && !va && !libre, off: !reste && 'Tous les gisements de cette mer sont trouvés', name: 'Prospecter en mer', desc: 'Le pétrolier cherche seul au large et trouve un gisement. Rien à choisir sur la carte. Il y monte ensuite une plateforme.', fn: () => { const r = G.fait('chercher', E.map((u) => u.id)) ?? 'ok'; if (r === 'ok') { Snd.play('order'); this.toast('Le pétrolier part chercher au large', 'non'); } else Snd.play('no'); this.sig = ''; this.panel(); } });
      } else if (!e.u && e.t === 'port' && S.merFacile && this.me.era >= 7 && e.p >= 1 && S.peutChercher(S.human, S.zonePort(e))) {
        const fin = finDuLarge(S, S.zonePort(e)), t = this.me.tech.offshore; for (const x of a) if (x.off === fin) x.off = x.id === 'unavpetrole' && t !== 2 ? (t === 1 ? 'Recherche « Prospection en mer » en cours' : 'Recherche d’abord « Prospection en mer » dans ce port') : false;
      }
      else if (!e.u && e.t === 'halle' && e.p >= 1 && E.length === 1 && this.me.era >= 5) { const q = this.boutonSonde([], 0); if (q.hot && !q.off) a.unshift(q); else a.push(q); } return a;
    },
    sondage(e) { if (e.auto && !e.n) { Snd.play('no'); return this.toast(FINI, '', { x: e.x, z: e.z }); } return avant.sondage.call(this, e); },
  });
  const R = Renderer.prototype, sync = R.syncBuildings;
  R.syncBuildings = function () {
    const S = this.S, L = S.world.sites, M = this.siteM; if (L && M) while (M.length < L.length) { const s = L[M.length], m = new T3.Mesh(s.mer ? bouee() : siteGeo(s.cle, s.gros), this.mat); m.receiveShadow = true; m.customDepthMaterial = this.dmat; m.position.set(s.x, s.mer ? 0 : S.world.height(s.x, s.z), s.z); m.rotation.y = s.i * 1.3; this.scene.add(m); M.push(m); } return sync.call(this);
  };
}
