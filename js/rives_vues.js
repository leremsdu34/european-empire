/* European Empire — moulin à eau au bord de l'eau, partie écran : pose libre, zones autorisées éclairées au sol, messages. À charger après petrolier_vues. */
'use strict';
{
  const U = UI, avant = {}; for (const k of ['startPlace', 'movePlace', 'ghost', 'fiche']) avant[k] = U[k];
  const regle = (S) => S.surRive && S.aRive(S.human), REFUS = 'À bâtir au bord d’une rivière, d’un lac ou de la mer', LIBRE = 'Pose-le où tu veux dans les zones claires, près de l’eau';
  Object.assign(U, {
    startPlace(t) {
      const r = avant.startPlace.call(this, t), S = this.S; if (t !== 'roue' || this.mode?.k !== 'place' || !regle(S)) return r; const l = this.mode.cells[0]; this.mode.txt = LIBRE; if (this.peut(t, l.i, l.j)) { this.ghost(); return r; }
      const c = S.rivePres(S.human, l.i + 1.5, l.j + 1.5, (i, j) => this.peut(t, i, j)); if (!c) { this.finPose(); this.toast('Aucune rive libre explorée près d’ici : déplace la vue vers une rivière ou la mer', 'bad'); Snd.play('no'); return; }
      this.mode.cells = [{ i: c[0], j: c[1] }]; this.ghost(); G.look(c[0] + 1.5, c[1] + 1.5); return r; // la vue va à la rive, le joueur choisit ensuite
    },
    movePlace(g, start) { // le doigt couvre ce qu'il montre : deux cases de tolérance
      const r = avant.movePlace.call(this, g, start), m = this.mode, S = this.S; if (m?.k !== 'place' || m.t !== 'roue' || !regle(S)) return r; const l = m.cells[0]; if (this.peut('roue', l.i, l.j)) return r;
      let b = null, bd = 2.5; for (let q = -2; q <= 2; q++) for (let k = -2; k <= 2; k++) { const e = Math.hypot(q, k); if (e < bd && this.peut('roue', l.i + q, l.j + k)) { bd = e; b = { i: l.i + q, j: l.j + k }; } } if (b) { m.cells = [b]; this.ghost(); } return r;
    },
    ghost() { avant.ghost.call(this); const m = this.mode, S = this.S; if (m?.t === 'roue' && m.cells && $('pl-ok').disabled && S.can(this.me, S.cost(this.me, 'b', 'roue')) && regle(S) && !m.cells.some((q) => S.presEau(q.i, q.j, BUILDINGS.roue.size))) $('plt').textContent = REFUS; },
    fiche(t) { const f = avant.fiche.call(this, t); if (t === 'roue' && regle(this.S)) f.desc = REFUS + '. ' + f.desc; return f; },
  });
  /* zones autorisées : les cases que le moulin peut occuper, autour de l'endroit regardé */
  const R = Renderer.prototype, fantome = R.setGhost, PORTEE = 24, efface = (r) => { if (r.zoneR) { r.scene.remove(r.zoneR.m); r.zoneR.m.geometry.dispose(); r.zoneR = null; } };
  R.setGhost = function (t, cells, o) {
    if (t !== 'roue' || !regle(this.S)) { efface(this); return fantome.call(this, t, cells, o); } const S = this.S, W = S.world, n = W.n, c = cells[0], z = this.zoneR;
    if (!z || z.S !== S || z.b !== S.blds.size || Math.hypot(z.i - c.i, z.j - c.j) > 9) {
      efface(this); const s = BUILDINGS.roue.size, pris = new Set(), P = [], y = (a, b) => W.height(a, b) + 0.09; for (let j = Math.max(1, c.j - PORTEE); j < Math.min(n - s, c.j + PORTEE); j++) for (let i = Math.max(1, c.i - PORTEE); i < Math.min(n - s, c.i + PORTEE); i++) if (S.canPlace('roue', S.human, i, j, true)) for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) pris.add((j + b) * n + i + a);
      for (const k of pris) { const i = k % n, j = (k / n) | 0; P.push(i, y(i, j), j, i, y(i, j + 1), j + 1, i + 1, y(i + 1, j), j, i + 1, y(i + 1, j), j, i, y(i, j + 1), j + 1, i + 1, y(i + 1, j + 1), j + 1); }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); const m = new T3.Mesh(g, this.zoneMat || (this.zoneMat = new T3.MeshBasicMaterial({ color: 0x8ff5c4, transparent: true, opacity: 0.5, depthWrite: false, side: T3.DoubleSide }))); m.renderOrder = 1; m.frustumCulled = false; this.scene.add(m); this.zoneR = { m, S, b: S.blds.size, i: c.i, j: c.j, k: pris.size };
    } return fantome.call(this, t, cells, o);
  };
}
