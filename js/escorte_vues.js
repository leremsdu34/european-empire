/* European Empire — protéger, se ranger, attaquer ensemble : boutons, gestes, aperçu des places, groupes au téléphone. Aucune règle ici.
   À charger après toutes les autres vues, avant clavier et main. */
'use strict';
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + Object.entries({
  garde: '<path fill="#4f8fe0" stroke="#f4e9d2" stroke-width="1.8" stroke-linejoin="round" d="M12 2.500 20 5v6.500c0 5-3.400 8.300-8 10-4.600-1.700-8-5-8-10V5z"/><path fill="#f4e9d2" d="m10.700 15.500-3.200-3.200 1.500-1.500 1.700 1.700 4.300-4.300 1.500 1.500z"/>',
  placer: '<path fill="none" stroke="#57e0c8" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" d="M12 13V3M8 7l4-4 4 4"/><g fill="#f4e9d2"><circle cx="4.500" cy="17" r="2"/><circle cx="9.500" cy="17" r="2"/><circle cx="14.500" cy="17" r="2"/><circle cx="19.500" cy="17" r="2"/></g>',
  assaillir: '<g fill="none" stroke="#f4e9d2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l5-6M12 21v-7M21 21l-5-6"/></g><circle cx="12" cy="7.500" r="5" fill="#d2442c" stroke="#f4e9d2" stroke-width="1.600"/><circle cx="12" cy="7.500" r="1.700" fill="#f4e9d2"/>',
  ...Object.fromEntries(Object.entries({ ligne: [[4, 8, 1], [9.3, 8, 1], [14.6, 8, 1], [20, 8, 1], [6.700, 14], [12, 14], [17.300, 14]], colonne: [[9, 4, 1], [15, 4, 1], [9, 9.500, 1], [15, 9.500, 1], [9, 15], [15, 15], [9, 20.500], [15, 20.500]], carre: [[5, 5, 1], [12, 5, 1], [19, 5, 1], [5, 12, 1], [12, 12], [19, 12, 1], [5, 19, 1], [12, 19, 1], [19, 19, 1]], large: [[4, 5, 1], [13, 5, 1], [20, 11, 1], [8, 12, 1], [4, 19], [14, 19]], ailes: [[3.500, 5, 1], [3.500, 11, 1], [20.500, 5, 1], [20.500, 11, 1], [9, 17], [15, 17]] }).map(([k, L]) => ['fo_' + k, L.map(([x, y, m]) => '<circle cx="' + x + '" cy="' + y + '" r="2.200" fill="' + (m ? '#ffd05a' : '#f4e9d2') + '"/>').join('')])),
}).map(([k, h]) => '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + h + '</symbol>').join('') + '</svg>');
{
  const nomGarde = (S, u) => { const o = u.ord; if (o.k !== 'escorte') return ''; if (o.rt !== undefined) return ', protège les convois'; const e = S.get(o.id); return e ? ', protège : ' + (e.u ? UD(e).name : bname(genreBat(e, S), e.niv || S.players[e.o].era, S.players[e.o].f)) : ''; };
  const f = texteArme; texteArme = (S, e) => f(S, e) + (e.u && e.o === S.human ? nomGarde(S, e) + (e.ord.k === 'rdv' ? e.ord.la ? ', attend les autres' : ', va au rassemblement' : '') : '');
}
{
  const U = UI, avant = {}; for (const k of ['actions', 'tap', 'setSel', 'finPose']) avant[k] = U[k];
  Object.assign(U, {
    fo: 0, rangs: null,
    troupes() { return this.mine().filter(gardien); },
    setSel(ids) { this.fo = 0; return avant.setSel.call(this, ids); },
    finPose() { this.rangs = null; return avant.finPose.call(this); },
    vers(k, t) { if (this.mode?.k === k) { this.finPose(); return; } this.finPose(); this.box = false; $('b-box').classList.remove('on'); this.mode = { k }; this.toast(t, 'non'); },
    actions(E) {
      const a = avant.actions.call(this, E), S = this.S, e = E[0]; if (!e || !e.u || e.o !== S.human || S.over !== null) return a; const M = E.filter((u) => u.u && u.o === S.human && gardien(u)), T = M.filter((u) => !estNavire(u)), ix = a.findIndex((q) => q.id === 'stop'); if (!M.length || ix < 0) return a;
      const ids = M.map((u) => u.id), tou = this.souris ? 'Clique' : 'Touche', f = T.length > 1 ? S.formeDe(T) || (T.some((u) => u.fo) ? '' : 'ligne') : '';
      if (this.fo && T.length > 1) return [{ id: 'foR', svg: 'retour', label: 'Retour', name: 'Retour', desc: 'Revient aux ordres.', fn: () => { this.fo = 0; } }, ...Object.entries(FORMATIONS).map(([k, [n, d]]) => ({ id: 'fo' + k, svg: 'fo_' + k, label: n, on: k === f, name: n, desc: d + ' Les troupes la gardent pour leurs prochains déplacements.', fn: () => { G.fait('former2', T.map((u) => u.id), k); this.fo = 0; Snd.play('order'); this.toast('Formation : ' + n.toLowerCase(), 'non'); } }))];
      const b = [{ id: 'gar', svg: 'garde', label: 'Protéger', on: this.mode?.k === 'garde' || M.every((u) => u.ord.k === 'escorte'), name: 'Protéger', desc: tou + ' ensuite une unité, un bâtiment ou un convoi, à toi ou à un allié. Tes troupes le suivent et n’attaquent que ce qui le menace.', fn: () => this.vers('garde', tou + ' l’unité, le bâtiment ou le convoi à protéger') }];
      if (M.length > 1) b.push({ id: 'ass', svg: 'assaillir', label: 'En groupe', on: this.mode?.k === 'groupe', name: 'Attaquer ensemble', desc: tou + ' ensuite la cible. Tes troupes se rassemblent hors de portée, s’attendent, puis attaquent toutes en même temps.', fn: () => this.vers('groupe', tou + ' la cible : tes troupes se rassemblent d’abord, puis attaquent ensemble') });
      b.push({ id: 'pla', svg: 'placer', label: 'Placer', on: this.mode?.k === 'rang', name: 'Placer', desc: 'Pose le doigt ou la souris à l’endroit voulu et glisse vers l’ennemi : tu vois la place de chacun, puis les troupes s’y rangent face à cette direction.', fn: () => this.vers('rang', 'Appuie à l’endroit voulu, glisse vers l’ennemi, puis relâche') });
      if (T.length > 1) b.push({ id: 'for' + f, svg: 'fo_' + (f || 'ligne'), label: 'Formation ›', name: 'Formation' + (f ? ' : ' + FORMATIONS[f][0].toLowerCase() : ''), desc: 'Ligne, colonne, carré, dispersé ou deux ailes.', fn: () => { this.fo = 1; $('cmd').scrollLeft = 0; } }); a.splice(ix, 0, ...b); return a;
    },
    convoiVise(x, y, h) { // le convoi dessiné sous le doigt : { c, r }
      if (h && h.cv && h.rt) return { c: h.cv, r: h.rt }; const S = this.S; let b = null, bd = this.souris ? 24 : 36; for (const r of S.accords || []) for (const c of r.cv) { const s = Math.min(c.l, c.s + Math.max(0, S.t - c.ts) * allure(c)), [X, Z] = posConvoi(c, s); if (r.a !== S.human && r.b !== S.human && !S.sees(X, Z)) continue; const q = G.R.screen(X, Math.max(-0.1, S.world.height(X, Z)) + (r.tp === 'air' ? 3.2 : 0.4), Z), d = Math.hypot(q.x - x, q.y - y); if (q.f && d < bd) { bd = d; b = { c, r }; } } return b;
    },
    garder(M, e, v, file) { // envoie M protéger e, ou le convoi v ; vrai si quelqu'un part
      const S = this.S, q = M.filter((u) => (v ? S.peutSuivre(u, v.r) : S.peutGarder(u, e))); if (!q.length) return false; G.fait('proteger', q.map((u) => u.id), e ? e.id : 0, v ? v.r.id : 0, !!file); const p = v ? posConvoi(v.c, v.c.s) : [e.x, e.z]; G.R.marks.push({ x: p[0], z: p[1], c: 0x5aa2ff, t: 0, r: 1.1 }); Snd.play('order');
      this.toast(v ? (v.r.tp === 'rail' ? 'Tes troupes se postent le long de la voie' : 'Tes troupes escortent les convois de cette route') : 'Tes troupes protègent : ' + (e.u ? UD(e).name : bname(genreBat(e, S), e.niv || S.players[e.o].era, S.players[e.o].f)), 'non'); return true;
    },
    tap(x, y, dbl, right) {
      const S = this.S, m = this.mode, k = m && m.k, M = this.troupes(); if (k !== 'garde' && k !== 'groupe' && k !== 'rang') { // troupes choisies, un convoi touché : elles l'escortent
        if (!m && M.length && M.length === this.mine().length && (S.accords || []).length && !this.choisis().length) { const h = G.R.pick(x, y, right === undefined ? 32 : 18), v = !h.e && this.convoiVise(x, y, h); if (v && M.some((u) => S.peutSuivre(u, v.r)) && this.garder(M, null, v, this.file)) return; } return avant.tap.call(this, x, y, dbl, right); }
      const fin = () => { this.finPose(); this.sig = ''; this.panel(); }, non = (t) => { Snd.play('no'); this.toast(t, 'bad'); }; if (!M.length) return fin(); const h = G.R.pick(x, y, 32), g = h.g || G.R.ground3(x, y), e = h.e;
      if (k === 'rang') { this.range(g, null); return fin(); }
      if (k === 'garde') {
        const v = !e && this.convoiVise(x, y, h); if (e && M.length === 1 && M[0] === e) return non('Cette unité ne peut pas se protéger elle-même'); if (e && e.o !== S.human && S.rel[S.human][e.o] !== 2) return non('On ne protège que ses troupes et celles de ses alliés'); if (!e && !v) return this.toast('Touche une unité, un bâtiment ou un convoi', 'bad');
        if (!this.garder(M, e, v, this.file)) return non(v ? v.r.tp === 'air' ? 'Un avion-cargo ne s’escorte pas depuis le sol' : S.rel[S.human][v.r.a] !== 2 && S.rel[S.human][v.r.b] !== 2 ? 'Ce convoi n’est ni à toi ni à un allié' : v.r.tp === 'mer' ? 'Il faut des navires de guerre pour escorter ce convoi' : 'Un navire ne peut pas suivre ce convoi' : e.u && UD(e).cls === 'nav' ? 'Il faut des navires de guerre pour protéger un navire' : 'Ces troupes ne peuvent pas protéger cette cible'); return fin();
      }
      if (e && e.o !== S.human && S.rel[S.human][e.o] === 1) return non('Tu es en paix avec ' + leaderOf(S.players[e.o]).name + ' : déclare d’abord la guerre'); const c = e && S.foe(e.o, S.human) ? e : null, r = G.fait('assaillir', M.map((u) => u.id), c ? c.x : g.x, c ? c.z : g.z, c ? c.id : 0);
      G.R.marks.push({ x: c ? c.x : g.x, z: c ? c.z : g.z, c: 0xff5a3c, t: 0, r: 1.1 }); Snd.play('order'); this.toast(r === 'direct' ? 'À l’attaque !' : 'Rassemblement, puis attaque tous ensemble', 'non'); fin();
    },
    /* ---------- placer, avec l'aperçu ---------- */
    sens(g, v) { const M = this.troupes(); if (v && Math.hypot(v.x - g.x, v.z - g.z) > 0.8) return Math.atan2(v.x - g.x, v.z - g.z); return Math.atan2(g.x - M.reduce((t, u) => t + u.x, 0) / M.length, g.z - M.reduce((t, u) => t + u.z, 0) / M.length); },
    apercu(g, v) { const S = this.S, M = this.troupes(), T = M.filter((u) => !estNavire(u)), a = this.sens(g, v), L = []; if (T.length) for (const [u, x, z] of S.places(T, g.x, g.z, a, S.formeDe(T) || 'ligne')) L.push({ x, z, c: rangDe(UD(u)) < 2 ? 0xffd05a : 0xf4e9d2, r: 0.5 }); for (let i = 0; i < 5; i++) L.push({ x: g.x + Math.sin(a) * (3.4 + i * 0.7), z: g.z + Math.cos(a) * (3.4 + i * 0.7), c: 0x57e0c8, r: 0.42 - i * 0.075 }); this.rangs = L; },
    range(g, v) { const M = this.troupes(); if (!M.length) return; G.fait('placer', M.map((u) => u.id), g.x, g.z, this.sens(g, v), this.assault ? 1 : 0, !!this.file); G.R.marks.push({ x: g.x, z: g.z, c: 0x57e0c8, t: 0, r: 1.1 }); this.but2 = { x: g.x, z: g.z, t: this.S.t }; Snd.play('order'); },
  });
  let pt = null; const cv = $('c'), sol = (e) => { const g = G.R.ground3(e.clientX, e.clientY), n = G.S.n; return { x: clamp(g.x, 0.5, n - 0.5), z: clamp(g.z, 0.5, n - 0.5) }; }, stop = (e) => { e.stopPropagation(); e.preventDefault(); };
  addEventListener('pointerdown', (e) => { if (e.target !== cv || UI.mode?.k !== 'rang' || !G.live() || e.button > 0) { if (pt && e.target === cv) stop(e); return; } stop(e); if (pt) { pt = null; UI.rangs = null; return; } Snd.start(); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* pointeur déjà parti */ } pt = { id: e.pointerId, g: sol(e), x: e.clientX, y: e.clientY, v: null }; UI.apercu(pt.g, null); }, true); // un deuxième doigt annule
  addEventListener('pointermove', (e) => { if (!pt || e.pointerId !== pt.id) return; stop(e); pt.v = Math.hypot(e.clientX - pt.x, e.clientY - pt.y) > 14 ? sol(e) : null; UI.apercu(pt.g, pt.v); }, true);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (!pt || e.pointerId !== pt.id) return; stop(e); const q = pt; pt = null; if (t === 'pointerup' && UI.mode?.k === 'rang') { UI.file = e.shiftKey; UI.range(q.g, q.v); UI.file = false; } UI.finPose(); UI.sig = ''; UI.panel(); }, true);
}
{ // aperçu des places et cercle bleu sous ce qui est protégé : des marques renouvelées à chaque image
  const R = Renderer.prototype, unites = R.syncUnits, evt = R.event;
  R.syncUnits = function (al, dt, sel) {
    const S = this.S, L = []; if (S && typeof UI !== 'undefined' && G.S === S) { if (UI.rangs) L.push(...UI.rangs); const vu = new Set(); let n = 0; for (const i of sel) { const u = S.units.get(i), o = u && u.o === S.human && u.ord; if (!o || o.k !== 'escorte') continue; const k = o.rt !== undefined ? 'r' + o.cv : o.id; if (vu.has(k) || ++n > 40) continue; vu.add(k); if (o.rt === undefined) { const e = S.get(o.id); if (e) L.push({ x: e.u ? e.px + (e.x - e.px) * al : e.x, z: e.u ? e.pz + (e.z - e.pz) * al : e.z, c: 0x5aa2ff, r: e.u ? (estNavire(e) ? 2.6 : 1.05) : e.s * 0.78 }); } else if (o.cv) { const r = (S.accords || []).find((q) => q.id === o.rt), c = r && r.cv.find((q) => q.id === o.cv); if (c) { const [x, z] = posConvoi(c, Math.min(c.l, c.s + Math.max(0, S.t - c.ts) * c.v)); L.push({ x, z, c: 0x5aa2ff, r: r.tp === 'mer' ? 2.6 : 1.05 }); } } } }
    for (const q of L) { q.t = -dt; q.fixe = 1; } this.marks = this.marks.filter((q) => !q.fixe).concat(L); return unites.call(this, al, dt, sel);
  };
  R.event = function (e) { if (e.k === 'sansgarde') { if (e.o === this.S.human && typeof G !== 'undefined' && G.state === 'play') UI.toast('Ce que tes gardes protégeaient n’est plus là', '', e); return; } return evt.call(this, e); };
}
