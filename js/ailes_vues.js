/* European Empire — appareils en vol : les choisir facilement, les mettre en chasse ou en patrouille. Aucune règle ici.
   À charger après toutes les autres vues, avant clavier et main. */
'use strict';
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + Object.entries({
  avion: '<path fill="#f4e9d2" d="M12 1.500c1 0 1.600 1.600 1.600 3.500v3.600l8 5.400v2.200l-8-2.400v4.400l2.700 2v1.700L12 20.800l-4.300 1.100v-1.700l2.700-2v-4.400l-8 2.400V14l8-5.400V5c0-1.900.6-3.500 1.600-3.500z"/>',
  chasseciel: '<g fill="none" stroke="#ff6a4d" stroke-width="1.800" stroke-linecap="round"><circle cx="12" cy="12" r="8.500"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4"/></g><path fill="#f4e9d2" d="M12 6.500c.6 0 .9.900.9 2v1.700l4 2.700v1.300l-4-1.200v2.200l1.400 1v.9L12 16.500l-2.300.6v-.9l1.400-1V13l-4 1.200v-1.300l4-2.700V8.500c0-1.100.3-2 .9-2z"/>',
  ronde: '<path fill="none" stroke="#5aa2ff" stroke-width="2" stroke-linecap="round" stroke-dasharray="3.500 3" d="M12 3.500a8.500 8.500 0 1 0 8.500 8.500"/><path fill="#f4e9d2" d="m22.500 10-5.200-1-3.800-4.800-1.600.4 1.500 4-3.200-.8-1-1.800-1.100.3.400 3.200 2.300 2.200 9.800-.3c1 0 1.900-.6 1.900-1.400z"/><circle cx="12" cy="13.500" r="1.600" fill="#ffd05a"/>',
}).map(([k, h]) => '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + h + '</symbol>').join('') + '</svg>');
document.getElementById('b-idle').insertAdjacentHTML('beforebegin', '<button id="b-air" class="rb" aria-label="Choisir les appareils en vol" hidden><svg><use href="#i-avion"/></svg><i id="airn"></i></button>');
{
  const f = texteArme; texteArme = (S, e) => f(S, e) + (e.u && e.o === S.human && e.mo ? e.mo.fin ? ', à l’attaque' : e.mo.k === 'ronde' ? ', en patrouille' : ', en chasse' : '') + (e.u && e.o === S.human && e.rav ? ', fait le plein' : '');
  const U = UI, avant = {}; for (const k of ['actions', 'vise2', 'top', 'envoyer', 'envoie']) avant[k] = U[k];
  const enVol = (S) => [...S.units.values()].filter((u) => u.o === S.human && UD(u).cls === 'air' && !u.gar && !u.sol && u.hp > 0);
  Object.assign(U, {
    avionSuivant() { // d'abord tous ceux qui volent, puis un à un
      const S = this.S, L = enVol(S).sort((a, b) => a.id - b.id); if (!L.length) { const b = [...S.blds.values()].find((q) => q.o === S.human && q.t === 'aerodrome' && q.p >= 1); if (b) { this.setSel([b.id]); G.look(b.x, b.z); } return; }
      const q = this.sel.size === 1 && L.findIndex((u) => this.sel.has(u.id)), tous = L.length > 1 && this.sel.size === L.length && L.every((u) => this.sel.has(u.id)); let i = tous ? 0 : q === false || q < 0 ? -1 : q + 1; if (i >= L.length) i = L.length > 1 ? -1 : 0;
      if (i < 0 && L.length > 1) { this.setSel(L.map((u) => u.id)); return this.toast(L.length + ' appareils en vol choisis. Touche encore pour les prendre un à un', 'non'); } const u = L[Math.max(0, i)]; this.setSel([u.id]); G.look(u.x, u.z);
    },
    enMission(ids, k, x, z) {
      const n = G.fait('mission', ids, k, x, z); this.sig = ''; if (n === 0) { Snd.play('no'); return this.toast(k === 'ronde' ? 'Trop loin du porte-avions pour patrouiller là' : 'Ces appareils ne peuvent pas chasser dans le ciel', 'bad'); } Snd.play('order');
      if (k === 'chasse' && x !== undefined) { G.R.marks.push({ x, z, c: 0xff6a4d, t: 0, r: 1.4 }); this.toast('Chasse : ' + (ids.length > 1 ? 'ils gardent' : 'il garde') + ' ce secteur', 'non'); } else if (k === 'chasse') this.toast('Chasse : ' + (ids.length > 1 ? 'ils attaquent' : 'il attaque') + ' tout appareil ennemi repéré', 'non'); else if (k === 'ronde') { G.R.marks.push({ x, z, c: 0x5aa2ff, t: 0, r: 1.4 }); this.toast('Patrouille en place', 'non'); } else this.toast('Mission terminée', 'non');
    },
    envoyer(M, g) { // des appareils en chasse envoyés quelque part y vont sans quitter la chasse
      const C = M.filter((u) => u.mo && u.mo.k === 'chasse'); if (!C.length) return avant.envoyer.call(this, M, g); const R = M.filter((u) => !C.includes(u)); this.enMission(C.map((u) => u.id), 'chasse', g.x, g.z); if (R.length) avant.envoyer.call(this, R, g);
    },
    envoie(h, g) { const b = this.base(), L = this.choisis(b); if (!L.length || (h && h.e) || !L.every((u) => u.mo && u.mo.k === 'chasse')) return avant.envoie.call(this, h, g); const ids = L.map((u) => u.id); this.mob = null; this.enMission(ids, 'chasse', g.x, g.z); if (!b.u) this.setSel(ids); this.sig = ''; this.panel(); return true; },
    vise2(g, e) { const m = this.mode; if (!m || m.k !== 'ronde') return avant.vise2.call(this, g, e); this.mode = null; const n = this.S.n; this.enMission(m.ids, 'ronde', clamp(g.x, 1.5, n - 1.5), clamp(g.z, 1.5, n - 1.5)); this.panel(); },
    actions(E) {
      const a = avant.actions.call(this, E), S = this.S; if (!(S.o.v >= V_BASES) || !E[0] || E[0].o !== S.human || S.over !== null) return a;
      const b = this.base(); let L; if (b) { if (this.vueBase(b) !== 'env') return a; L = this.choisis(b); if (!L.length) L = this.parc(b).filter((u) => intercepteur(S, u)); } else L = E.filter((u) => u.u && u.o === S.human && UD(u).cls === 'air');
      const R = L.filter(faitRonde), C = R.filter((u) => chasseCiel(S, u)); if (!R.length) return a; const tou = this.souris ? 'Clique' : 'Touche', onC = C.length > 0 && C.every((u) => u.mo && u.mo.k === 'chasse'), onR = R.every((u) => u.mo && u.mo.k === 'ronde'), B = [];
      if (C.length) B.push({ id: 'mch' + C.length, svg: 'chasseciel', label: 'Chasse', on: onC, name: 'Mode chasse', desc: onC ? 'Touche pour arrêter : ils rentrent à la base.' : 'Ils attaquent d’eux-mêmes tous les avions, hélicoptères, drones et avions-cargos ennemis repérés. En guerre, ils restent en vol ; en paix, ils attendent à la base. ' + tou + ' un lieu pour les y envoyer : ils y restent en chasse.', fn: () => this.enMission(C.map((u) => u.id), onC ? '' : 'chasse') });
      B.push({ id: 'mro' + R.length, svg: 'ronde', label: 'Patrouille', on: onR || this.mode?.k === 'ronde', name: 'Mode patrouille', desc: onR ? 'Touche pour arrêter : ils rentrent à la base.' : tou + ' ensuite le lieu à surveiller, sur la carte ou la mini-carte. Ils tournent autour et attaquent les ennemis qui s’y montrent, le ciel d’abord.', fn: () => { if (this.mode?.k === 'ronde') { this.mode = null; return; } if (onR) return this.enMission(R.map((u) => u.id), ''); this.finPose(); this.mode = { k: 'ronde', ids: R.map((u) => u.id) }; this.toast(tou + ' le lieu à surveiller', 'non'); } });
      let i = b ? a.findIndex((q) => q.id === 'moR') : 0; if (i < 0) i = a.filter((q) => /^mo/.test(q.id)).length; a.splice(i, 0, ...B); return a;
    },
    top(...q) { const r = avant.top.apply(this, q), S = this.S, n = enVol(S).length, b = $('b-air'), v = n > 0 || [...S.blds.values()].some((e) => e.o === S.human && e.t === 'aerodrome' && e.p >= 1); if (b.hidden === v) b.hidden = !v; const t = n ? '' + n : ''; if ($('airn').textContent !== t) $('airn').textContent = t; return r; },
  });
  $('b-air').onclick = () => U.avionSuivant();
}
{
  const R = Renderer.prototype, { pick, syncUnits, event } = R; let appui = null; // l'avion bouge pendant le clic : on garde celui qui était dessous à l'appui
  const volant = (e) => e && e.u && UD(e).cls === 'air' && !e.gar;
  R.pick = function (px, py, tol = 30) {
    const S = this.S, m = appui; if (m && !m.fini && performance.now() - m.n < 900 && Math.hypot(px - m.x, py - m.y) < 14 && S.units.get(m.e.id) === m.e && !m.e.gar) return { e: m.e, g: this.ground3(px, py) };
    const h = pick.call(this, px, py, tol); if (h.cv || (h.e && h.e.u)) return h; const doigt = tol > 24, g = h.g || this.ground3(px, py), max = (doigt ? 32 : 20) * (h.e ? 0.55 : 1); let b = null; // un petit dessin rapide se vise moins bien qu'un homme
    this.ray.setFromCamera(new T3.Vector2((px / this.w) * 2 - 1, -(py / this.h) * 2 + 1), this.cam); for (const u of S.units.values()) { if (!volant(u) || !this.shown.has(u.id)) continue; const q = this.viseUnite(u, px, py, max, g); if (q && (!b || q.d < b.d)) b = q; } return b ? { e: b.e, g } : h;
  };
  addEventListener('pointerdown', (e) => {
    const a = appui, n = performance.now(); appui = null; if (e.target !== $('c') || !G.live() || !e.isPrimary || (UI.mode && UI.mode.k !== 'garde')) return; const h = G.R.pick(e.clientX, e.clientY, e.pointerType === 'mouse' ? 18 : 32);
    if (volant(h.e)) appui = { e: h.e, x: e.clientX, y: e.clientY, n }; else if (a && n - a.n < 450 && !h.e && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 30) appui = { e: a.e, x: e.clientX, y: e.clientY, n }; // deuxième touche d'un double clic
  }, true);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { const a = appui; if (a) setTimeout(() => { a.fini = 1; }, 0); }, true);
  R.syncUnits = function (al, dt, sel) { // cercle de patrouille en pointillé, proie cerclée de rouge
    const S = this.S, L = []; if (S && typeof UI !== 'undefined' && G.S === S) { const vu = new Set(); for (const i of sel) { const u = S.units.get(i), m = u && u.o === S.human && u.mo; if (!m || L.length > 200) continue; if (m.k === 'ronde') { const k = m.x + ',' + m.z; if (vu.has(k)) continue; vu.add(k); for (let j = 0; j < 28; j++) { const a = (j / 28) * Math.PI * 2; L.push({ x: clamp(m.x + Math.sin(a) * AILE.zone, 0.5, S.n - 0.5), z: clamp(m.z + Math.cos(a) * AILE.zone, 0.5, S.n - 0.5), c: 0x5aa2ff, r: 0.3 }); } } else if (m.fixe && !vu.has('c' + m.x + ',' + m.z)) { vu.add('c' + m.x + ',' + m.z); for (let j = 0; j < 20; j++) { const a = (j / 20) * Math.PI * 2; L.push({ x: clamp(m.x + Math.sin(a) * AILE.rayon, 0.5, S.n - 0.5), z: clamp(m.z + Math.cos(a) * AILE.rayon, 0.5, S.n - 0.5), c: 0xff6a4d, r: 0.3 }); } } if (m.k === 'chasse' && u.ord.k === 'ciel' && u.ord.id) { const e = S.units.get(u.ord.id); if (e && this.shown.has(e.id) && !vu.has(e.id)) { vu.add(e.id); L.push({ x: e.rx_, z: e.rz_, c: 0xff5a3c, r: 1.1 }); } } } }
    for (const q of L) { q.t = -dt; q.mission = 1; } this.marks = this.marks.filter((q) => !q.mission).concat(L); return syncUnits.call(this, al, dt, sel);
  };
  R.event = function (e) { if (e.k === 'alerteciel') { if (e.o === this.S.human && G.state === 'play') UI.toast('Appareil ennemi repéré : tes chasseurs décollent', '', e); return; } return event.call(this, e); };
}
