/* European Empire — villageois rattachés aux fermes, partie écran : boutons du champ et texte. À charger après menus. */
'use strict';
function texteChamp(S, b) { const n = S.fermes ? S.paysans(b).length : S.units.get(b.w)?.ord.id === b.id ? 1 : 0; return !n ? ', sans villageois' : S.fermes ? ', ' + n + ' villageois sur ' + PLACES_CHAMP : ''; }
{
  const U = UI, avant = U.actions;
  U.actions = function (E) {
    let a = avant.call(this, E); const S = this.S; if (!E.length || !S.fermes || !E.every((b) => !b.u && b.t === 'champ' && b.o === S.human)) return a; const C = E.filter((b) => b.p >= 1); if (!C.length) return a; a = a.filter((q) => q.id !== 'cult');
    const n = C.reduce((s, b) => s + S.placesChamp(b), 0), k = C.reduce((s, b) => s + S.paysans(b).length, 0), un = C.length < 2, plein = un ? 'Ce champ est complet' : 'Ces champs sont complets';
    const fait = (ordre, L, nb) => { let q = 0; for (const b of L) if (G.fait(ordre, b.id, nb) !== 'no') q++; else break; if (q) Snd.play('order'); else { Snd.play('no'); this.toast('Aucun villageois disponible', 'bad'); } this.sig = ''; this.panel(); };
    const moins = () => C.filter((b) => S.placesChamp(b) > 0).sort((x, y) => S.paysans(x).length - S.paysans(y).length || x.id - y.id);
    a.unshift({ id: 'ch1' + n, img: G.R.icons.u_colon, label: 'Rattacher', hot: !k, off: !n && plein, name: 'Rattacher un villageois', desc: 'Le villageois le plus proche vient travailler ici et y reste, d’abord ceux qui n’ont rien à faire. Il ne fait plus d’aller-retour au grenier.', fn: () => fait('affecter', moins().slice(0, 1), 1) },
      { id: 'ch3' + n, svg: 'pop', label: 'Remplir', off: !n && plein, name: un ? 'Remplir le champ' : 'Remplir les champs', desc: 'Envoie les villageois les plus proches, jusqu’à ' + PLACES_CHAMP + ' par champ.', fn: () => fait('affecter', moins(), PLACES_CHAMP) },
      { id: 'ch0' + k, svg: 'walk', label: 'Retirer', off: !k && 'Personne ne travaille ici', name: 'Retirer un villageois', desc: 'Un villageois quitte le champ, prêt pour un autre travail.', fn: () => fait('detacher', C.filter((b) => S.paysans(b).length).slice(0, 1), 1) }); return a;
  };
}
