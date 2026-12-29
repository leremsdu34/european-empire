/* European Empire — escarmouches : choix du joueur, annonces, tension affichée. À charger après ui. */
'use strict';
/* « tension 12 sur 36 », vue du joueur : ce que l'autre a sur le cœur contre lui */
function texteTension(S, i) {
  const H = S.human; if (!S.heurtsOk || !(H >= 0) || S.rel[H][i] !== 1) return ''; const h = heurtEntre(S, H, i), t = Math.ceil(tension(S, i, H)), p = S.players[i];
  return (h && h.on ? ', accrochage en cours' : '') + (t > 0 ? ', tension ' + t + (p.ai && !p.garde && DIFF[S.o.diff].attaque ? ' sur ' + seuilGuerre(S, i, H) : '') : '');
}
Object.assign(UI, {
  /* des soldats choisis, un pays en paix touché : escarmouche, guerre, ou simple regard */
  accroche(e, M) {
    const S = this.S, H = S.human, p = S.players[e.o], L = leaderOf(p), ids = M.map((u) => u.id), h = heurtEntre(S, H, e.o);
    const part = () => { const r = G.fait('escarmouche', ids, e.id); if (r === 0) { Snd.play('no'); return this.toast('Aucune de ces troupes ne peut mener cette escarmouche', 'bad'); } G.R.marks.push({ x: e.x, z: e.z, c: 0xff9a3c, t: 0 }); Snd.play('order'); this.toast((r > 1 ? r + ' soldats partent' : 'Tes soldats partent') + ' pour une escarmouche', 'non'); };
    if (S.enPaix()) { this.toast('La paix de départ vous lie encore'); this.setSel([e.id]); return; }
    const coeur = heurtInterdit(e); if (h && !coeur) return part(); // déjà aux prises : l'ordre part aussitôt
    const pacte = p.treaty[H] > S.t, fin = () => this.close(), t = Math.ceil(tension(S, e.o, H));
    const b = this.modal('<h2>' + stateName(p) + '</h2><p>Tu es en paix avec ' + L.name + '.</p>' + (coeur ? '<p>S’en prendre au cœur de son pays, c’est la guerre.</p>' : '<p><b>Escarmouche</b> : ' + HEURT.max + ' soldats au plus, un combat autour de cette cible. Le reste du pays demeure en paix.' + (p.ai && DIFF[S.o.diff].attaque ? ' Si la tension dépasse ' + seuilGuerre(S, e.o, H) + (t ? ' (elle est à ' + t + ')' : '') + ', ' + L.name + ' te déclare la guerre.' : '') + (pacte ? ' Un traité vous lie : chaque tort compte double.' : '') + '</p>')
      + (coeur ? '' : '<button class="btn go" data-h="e">Lancer une escarmouche</button>') + '<button class="btn war" data-h="g">Déclarer la guerre…</button><button class="btn" data-h="v">Regarder seulement</button>', fin);
    b.onclick = (ev) => { const q = ev.target.closest('[data-h]'); if (!q) return; this.close(); if (q.dataset.h === 'e') part(); else if (q.dataset.h === 'g') { this.talk(e.o); this.choose('war'); } else this.setSel([e.id]); };
  },
  heurt(e) { // annonces
    const S = this.S, H = S.human, q = e.a === H ? e.b : e.b === H ? e.a : -1; if (q < 0) return; const n = leaderOf(S.players[q]).court;
    if (e.f === 'fin') { const t = texteTension(S, q); return this.toast('Accrochage terminé avec ' + n + t, '', e); }
    if (e.b === H) { Snd.play('alarm'); this.toast('Escarmouche : ' + n + ' t’accroche ici. Ce n’est pas la guerre', 'bad', e); } else this.toast('Escarmouche engagée contre ' + n, '', e);
  },
});
