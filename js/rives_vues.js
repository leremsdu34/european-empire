/* European Empire — moulin à eau au bord de l'eau, partie écran : emplacement proposé et messages. À charger après petrolier_vues. */
'use strict';
{
  const U = UI, avant = {}; for (const k of ['startPlace', 'movePlace', 'ghost', 'fiche']) avant[k] = U[k];
  const regle = (S) => S.surRive && S.aRive(S.human), REFUS = 'À bâtir au bord d’une rivière, d’un lac ou de la mer';
  Object.assign(U, {
    startPlace(t) {
      const r = avant.startPlace.call(this, t), S = this.S; if (t !== 'roue' || this.mode?.k !== 'place' || !regle(S)) return r; const l = this.mode.cells[0]; if (this.peut(t, l.i, l.j)) { this.ghost(); return r; }
      const c = S.rivePres(S.human, l.i + 1.5, l.j + 1.5, (i, j) => this.peut(t, i, j)); if (!c) { this.finPose(); this.toast('Aucune rive libre explorée près d’ici : déplace la vue vers une rivière ou la mer', 'bad'); Snd.play('no'); return; }
      this.mode.cells = [{ i: c[0], j: c[1] }]; this.mode.txt = 'Rive la plus proche. Touche ailleurs pour déplacer'; this.ghost(); G.look(c[0] + 1.5, c[1] + 1.5); return r;
    },
    movePlace(g, start) { // comme un port, il se cale sur la rive proche du doigt
      const r = avant.movePlace.call(this, g, start), m = this.mode, S = this.S; if (m?.k !== 'place' || m.t !== 'roue' || !regle(S)) return r; const l = m.cells[0]; if (this.peut('roue', l.i, l.j)) return r;
      let b = null, bd = 5; for (let q = -4; q <= 4; q++) for (let k = -4; k <= 4; k++) { const e = Math.hypot(q, k); if (e < bd && this.peut('roue', l.i + q, l.j + k)) { bd = e; b = { i: l.i + q, j: l.j + k }; } } if (b) { m.cells = [b]; this.ghost(); } return r;
    },
    ghost() { avant.ghost.call(this); const m = this.mode, S = this.S; if (m?.t === 'roue' && m.cells && $('pl-ok').disabled && S.can(this.me, S.cost(this.me, 'b', 'roue')) && regle(S) && !m.cells.some((q) => S.presEau(q.i, q.j, BUILDINGS.roue.size))) $('plt').textContent = REFUS; },
    fiche(t) { const f = avant.fiche.call(this, t); if (t === 'roue' && regle(this.S)) f.desc = REFUS + '. ' + f.desc; return f; },
  });
}
