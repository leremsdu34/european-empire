/* European Empire — pétrole facile, partie écran : prospecter en un seul geste, gisements apparus en cours de partie. À charger après petrolier_vues et menus, avant main. */
'use strict';
{
  const U = UI, avant = { boutonSonde: U.boutonSonde, actions: U.actions, sondage: U.sondage };
  const finTerre = (S) => (S.sure && S.libresTerre(S.human) ? S.libresTerre(S.human) + ' gisements libres t’attendent déjà : bâtis un derrick dessus' : 'Tout le pétrole de ton pays est déjà trouvé'), finMer = (S, zone) => (S.sure && zone && S.libresMer(S.human, zone) ? S.libresMer(S.human, zone) + ' gisements libres t’attendent déjà : monte une plateforme dessus' : S.sure ? 'Plus de place pour un gisement dans cette eau' : 'Tous les gisements de cette mer sont trouvés');
  Object.assign(U, {
    prospecte(ids) { const r = G.fait('prospecterSeul', ids) ?? 'ok'; if (r === 'ok') { Snd.play('order'); this.toast('Un villageois part chercher du pétrole', 'non'); } else { Snd.play('no'); this.toast(r === 'vide' ? finTerre(this.S) : 'Aucun villageois disponible', 'bad'); } this.sig = ''; this.panel(); },
    boutonSonde(E, mer) {
      const S = this.S; if (!S.facile || mer) return avant.boutonSonde.call(this, E, mer); const L = E.filter((u) => u.u && u.t === 'colon'), va = [...S.units.values()].filter((u) => u.o === S.human && u.ord.k === 'prospecte' && u.t === 'colon').length, libre = S.petroleDe(S.human).some((s) => S.connu(s) && !S.world.occ[s.j * S.n + s.i]);
      return { id: 'sonde', svg: 'petrole', label: 'Prospecter', on: va > 0, hot: !libre && !va, off: !S.resteAChercher(S.human) && finTerre(S), name: 'Prospecter', desc: 'Un villageois part tout seul chercher du pétrole près de ton centre et trouve un gisement à chaque fois. Rien à choisir sur la carte.', fn: () => this.prospecte(L.map((u) => u.id)) };
    },
    actions(E) {
      let a = avant.actions.call(this, E); const S = this.S, e = E[0]; if (!e || !S.facile || e.o !== S.human) return a;
      if (e.u && E.every((u) => u.t === 'navpetrole')) {
        const zone = S.zoneDe(e), va = E.some((u) => u.ord.k === 'prospecte'), reste = S.peutChercher(S.human, zone), libre = S.sitesLibres(S.human, zone).length; a = a.filter((q) => q.id !== 'sonde' && q.id !== 'chercher'); // toujours là, même quand il n'y a plus rien à trouver
        if (!S.sure) a.unshift({ id: 'chercher', svg: 'petrole', label: 'Prospecter', on: va, hot: reste && !va && !libre, off: !reste && finMer(S, zone), name: 'Prospecter en mer', desc: 'Le pétrolier cherche seul au large et trouve un gisement. Rien à choisir sur la carte. Il y monte ensuite une plateforme.', fn: () => { const r = G.fait('chercher', E.map((u) => u.id)) ?? 'ok'; if (r === 'ok') { Snd.play('order'); this.toast('Le pétrolier part chercher au large', 'non'); } else Snd.play('no'); this.sig = ''; this.panel(); } });
        else { const tour = E.filter((u) => u.ord.tour).length === E.length, ici = zone && S.world.ntaille[zone] >= BASSIN; if (tour) a = a.filter((q) => q.svg !== 'stop'); a.unshift({ id: 'chercher', svg: tour ? 'stop' : 'petrole', label: tour ? 'Arrêter' : 'Prospecter', on: tour, hot: !tour && !va && !libre, off: !ici && 'Cette eau est trop petite pour chercher du pétrole', name: tour ? 'Arrêter l’exploration' : 'Prospecter en mer', desc: tour ? 'Le pétrolier explore les mers tout seul. Touche ici pour qu’il s’arrête.' : 'Un seul clic : le pétrolier parcourt les mers tout seul et cherche gisement après gisement, jusqu’à ce que tu l’arrêtes ou lui donnes un autre ordre.', fn: () => { const r = G.fait('chercher', E.map((u) => u.id), tour ? 1 : 0) ?? 'ok'; if (r === 'ok') { Snd.play('order'); this.toast(tour ? 'Le pétrolier s’arrête' : 'Le pétrolier part explorer les mers tout seul', 'non'); } else Snd.play('no'); this.sig = ''; this.panel(); } }); }
      } else if (!e.u && e.t === 'port' && S.merFacile && this.me.era >= 7 && e.p >= 1 && S.peutChercher(S.human, S.zonePort(e))) {
        const fin = finDuLarge(S, S.zonePort(e)), t = this.me.tech.offshore; for (const x of a) if (x.off === fin) x.off = x.id === 'unavpetrole' && t !== 2 ? (t === 1 ? 'Recherche « Prospection en mer » en cours' : 'Recherche d’abord « Prospection en mer » dans ce port') : false;
      }
      else if (!e.u && e.t === 'halle' && e.p >= 1 && E.length === 1 && this.me.era >= 5) { const q = this.boutonSonde([], 0); if (q.hot && !q.off) a.unshift(q); else a.push(q); } return a;
    },
    sondage(e) { if (e.auto && !e.n) { Snd.play('no'); return this.toast(finTerre(this.S), '', { x: e.x, z: e.z }); } return avant.sondage.call(this, e); },
  });
  const R = Renderer.prototype, sync = R.syncBuildings, evt = R.event;
  R.event = function (e) { if (e.k === 'rondemer') { if (e.o === this.S.human && (typeof G === 'undefined' || G.state === 'play')) { const z = this.S.world.nzoneAt(e.x, e.z), n = z ? this.S.libresMer(this.S.human, z) : 0; if (n) UI.toast(n + ' gisements en mer attendent une plateforme. Le pétrolier continue d’explorer', '', e); } return; } if (e.k === 'finlarge' && this.S.sure) { if (e.o === this.S.human && (typeof G === 'undefined' || G.state === 'play')) UI.toast(finMer(this.S, this.S.zoneDe(e)), '', e); return; } return evt.call(this, e); };
  R.syncBuildings = function () {
    const S = this.S, L = S.world.sites, M = this.siteM; if (L && M) while (M.length < L.length) { const s = L[M.length], m = new T3.Mesh(s.mer ? bouee() : siteGeo(s.cle, s.gros), this.mat); m.receiveShadow = true; m.customDepthMaterial = this.dmat; m.position.set(s.x, s.mer ? 0 : S.world.height(s.x, s.z), s.z); m.rotation.y = s.i * 1.3; this.scene.add(m); M.push(m); } return sync.call(this);
  };
}
