/* European Empire — l'université et l'arbre des savoirs, côté écran : modèles du bâtiment, écran de l'arbre (savoirs, bâtiments, technologies), cadenas sur ce qui demande un savoir.
   Aucune règle ici. À charger après toutes les autres vues, avant clavier. */
'use strict';
{ // un même plan d'études, quatre âges : portique, cloître, palais à coupole, campus
  const arbre = (g, x, z, h) => { g.cyl(0.03, 0.045, h * 0.5, x, 0, z, 0x6e5238, { seg: 6 }); g.ball(h * 0.3, h * 0.36, h * 0.3, x, h * 0.72, z, 0x5f7d45, { det: 1, m: 'leaf' }); };
  const livre = (g, x, y, z, T) => { for (const s of [-1, 1]) g.box(0.2, 0.03, 0.27, x + s * 0.095, y, z, 0xf4ecd8, { m: 'plaster', rz: s * 0.24 }); g.box(0.44, 0.02, 0.31, x, y - 0.035, z, T, { m: 'cloth' }); };
  MODELS.universite = function (g, S, e, T) {
    pad(g, 3, e);
    if (e < 3) {
      if (S.stone !== 0xc4bcab) { // portique à colonnes autour d'une cour
        g.box(2.5, 0.16, 2.5, 0, 0, 0, S.stone, { m: 'stone' }); at(g, 0, 0.1, -0.72, 0, () => house(g, { ...S, up: 0 }, 0, 0, 2.3, 0.8, 0.95, 0, { door: 0.36 }));
        for (const a of [-1, 1]) { for (let i = 0; i < 4; i++) column(g, a * 1.08, -0.1 + i * 0.38, 0.72, 0.055, 0.16, S.stone); g.box(0.2, 0.08, 1.4, a * 1.08, 0.93, 0.47, S.stone, { m: 'plaster' }); g.roof(0.5, 0.14, 1.5, a * 1.08, 1.0, 0.47, S.roof, { m: 'tile', t: 0.04 }); }
        g.box(0.3, 0.4, 0.3, 0, 0.16, 0.5, S.stone, { m: 'stone' }); livre(g, 0, 0.62, 0.5, T);
      } else { // assemblée sous les arbres, bancs de bois en rond, maison du savoir
        house(g, S, 0, -0.7, 1.7, 0.95, 0.7); for (let i = 0; i < 7; i++) { const a = -0.35 + i * 0.64; g.cyl(0.1, 0.11, 0.17, Math.cos(a) * 0.72, 0, 0.55 + Math.sin(a) * 0.55, 0x8a6a4a, { seg: 9, m: 'plank' }); } g.box(0.26, 0.5, 0.18, 0, 0, 0.55, 0xd9d4c8, { m: 'rock', taper: 0.8 }); arbre(g, -1.15, 0.5, 1.5); arbre(g, 1.18, 0.95, 1.7);
      }
    } else if (e < 5) { // cloître : quatre ailes, une tour, un puits au milieu
      const V = { ...S, up: 0, dorm: 0, step: 0 }; house(g, V, 0, -0.98, 2.6, 0.72, 0.95, 0, { door: 0 }); for (const a of [-1, 1]) house(g, V, a * 0.99, 0.12, 0.66, 1.6, 0.8, 0, { door: 0 });
      for (let i = 0; i < 5; i++) g.arch(0.26, 0.2, 0.05, -0.56 + i * 0.28, 0.34, -0.6, 0x3a2f28); for (let i = 0; i < 5; i++) g.box(0.2, 0.3, 0.05, -0.56 + i * 0.28, 0.05, -0.6, 0x3a2f28);
      g.box(0.56, 1.95, 0.56, 0, 0, 1.08, S.wm === 'plank' ? S.wall : S.stone, { m: S.wm === 'plank' ? 'plank' : 'stone' }); g.box(0.64, 0.07, 0.64, 0, 1.95, 1.08, S.stone, { m: 'plaster' }); g.cone(0.47, 0.75, 0, 2.02, 1.08, S.rm === 'thatch' ? 0x7a5a42 : S.roof, { seg: 4, ry: 0.785, m: 'tile' }); clock(g, 0, 1.55, 1.37, 0.16); g.arch(0.34, 0.24, 0.05, 0, 0.4, 1.36, 0x3a2f28); g.box(0.34, 0.4, 0.05, 0, 0, 1.36, 0x3a2f28); // porche
      for (const a of [-1, 1]) g.box(0.5, 0.5, 0.12, a * 0.5, 0, 1.08, S.stone, { m: 'stone' }); g.box(1.2, 0.02, 1.1, 0, 0.03, 0.15, 0x7f9a58, { m: 'grass' }); g.cyl(0.14, 0.16, 0.22, 0, 0.03, 0.15, S.stone, { seg: 12, m: 'stone' }); banner(g, 0, 0.85, 1.38, 0.24, 0.42, T);
    } else if (e < 7) { // palais des sciences : portique, fronton et coupole d'observatoire
      const V = { ...S, k: 'haut', mans: 0 }; house(g, V, 0, -0.45, 2.6, 1.15, 1.25, 0, { fl: 2, door: 0 }); g.box(1.3, 0.14, 0.62, 0, 0, 0.42, S.stone, { m: 'stone' }); for (let i = 0; i < 4; i++) g.box(1.3, 0.035, 0.12, 0, i * 0.035, 1.02 - i * 0.09, S.stone, { m: 'stone' });
      for (let i = 0; i < 6; i++) column(g, -0.55 + i * 0.22, 0.62, 0.98, 0.045, 0.14, 0xefe8d8); g.box(1.34, 0.12, 0.62, 0, 1.15, 0.4, 0xefe8d8, { m: 'plaster' }); g.gable(1.34, 0.3, 0.6, 0, 1.27, 0.4, 0xefe8d8, { m: 'plaster' }); g.roof(1.46, 0.31, 0.68, 0, 1.27, 0.4, S.roof, { m: 'tile', t: 0.035 }); g.box(0.3, 0.6, 0.05, 0, 0.14, 0.15, 0x5a3f2a, { m: 'plank' });
      dome(g, 0, 1.55, -0.45, 0.44, e > 5 ? 0x7fa396 : S.roof, { drum: 0xefe8d8, dm: 'plaster' }); g.box(0.07, 0.34, 0.1, 0, 2.02, -0.12, 0x2b3236, { m: 'glass', rx: -0.7 });
      livre(g, 1.02, 0.5, 0.85, T); g.box(0.26, 0.42, 0.26, 1.02, 0, 0.85, S.stone, { m: 'stone' }); arbre(g, -1.1, 0.75, 1.0); g.flag(-0.6, 1.5, 0.4, 0.9, T, { w: 0.4, fh: 0.26 }); return;
    } else { // campus : bibliothèque de verre, tour de recherche, amphithéâtre, pelouse
      at(g, -0.55, 0, -0.72, 0, () => modern(g, S, 1.5, 0.95, 0, { fl: 4, door: 0.3 })); at(g, 0.9, 0, -0.5, 0, () => modern(g, S, 0.8, 1.5, 0, { fl: 2, door: 0 })); g.cyl(0.52, 0.56, 0.5, -0.7, 0, 0.62, 0xe4e4e0, { seg: 22, m: 'concrete' }); g.cyl(0.535, 0.535, 0.2, -0.7, 0.2, 0.62, 0x5a7284, { seg: 22, m: 'glass' }); g.turn('amphi', [[1, 0], [0.9, 0.16], [0.5, 0.3], [0.001, 0.34]], -0.7, 0.5, 0.62, 0xb9bfc2, { seg: 22, m: 'steel', s: [0.58, 0.6, 0.58] });
      g.box(1.25, 0.02, 1.0, 0.62, 0.03, 0.82, 0x7f9a58, { m: 'grass' }); arbre(g, 0.3, 1.1, 0.8); arbre(g, 1.05, 0.65, 0.95); g.box(0.16, 0.012, 1.0, 0.68, 0.045, 0.82, 0xd8d3c6, { m: 'concrete' }); radar(g, 0.95, 0.98, -0.85); livre(g, 0.68, 0.34, 1.2, T); g.box(0.2, 0.28, 0.2, 0.68, 0.03, 1.2, 0xc9c9c2, { m: 'concrete' });
    }
    g.flag(-1.32, 0, 1.3, 1.7, T);
  };
}
{
  const t = (d) => '<path d="' + d + '"/>', o = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
  const DESSIN = { // un petit dessin au trait par savoir
    sv_geometrie: o(12, 4, 1.6) + t('M11 5.500 6 20M13 5.500 18 20M7.500 15c3 2 6 2 9 0'), sv_voute: t('M3 20V12a9 9 0 0 1 18 0v8M8 20v-7a4 4 0 0 1 8 0v7M3 20h5M16 20h5M12 3v6'), sv_perspective: t('M12 2l3 6 7 1-4 6 1 7-7-3-7 3 1-7-4-6 7-1z'), sv_thermo: t('M9 14V4a2.500 2.500 0 0 1 5 0v10a4.500 4.500 0 1 1-5 0zM11.500 8v9M17 5h4M17 9h3'), sv_electro: t('M13 2 5 13h6l-1 9 8-12h-6z'), sv_nucleaire: o(12, 12, 1.800) + '<ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    sv_agronomie: t('M12 22V7M12 11c-4 0-5-3-5-5 3 0 5 2 5 5zM12 11c4 0 5-3 5-5-3 0-5 2-5 5zM12 17c-4 0-5-3-5-5 3 0 5 2 5 5zM12 17c4 0 5-3 5-5-3 0-5 2-5 5z'), sv_moulins: o(12, 12, 3) + o(12, 12, 7) + t('M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2'), sv_botanique: o(12, 8, 2) + t('M12 6c-2-5 2-5 0 0M14 8c5-2 5 2 0 0M12 10c2 5-2 5 0 0M10 8c-5 2-5-2 0 0M12 12v10M12 19c4 0 6-2 6-5-4 0-6 2-6 5z'), sv_mecanisation: o(7, 16, 4.500) + o(18, 18, 2.500) + t('M11 16h4.500M7 11V5h6l2 7h5v4M5 5h9'), sv_moteur: t('M8 3h8v6H8zM12 9v5M9 14h6l2 7H7zM5 5v2M19 5v2'), sv_robotique: t('M5 9h14v10H5zM12 9V5M9 19v2M15 19v2M2 13v3M22 13v3M9 16h6') + o(12, 4, 1) + o(9, 13, 1) + o(15, 13, 1),
    sv_siege: t('M3 20h18M6 20l5-9 5 9M4 5l16 8M4 5l-1 4h3zM20 13v4') + o(11, 9, 1), sv_metallurgie: t('M3 8h13c0 3 2 4 5 4-2 3-6 3-7 3v3h3v3H6v-3h3v-3c-4 0-6-3-6-7z'), sv_balistique: o(5, 18, 2.500) + t('M7 15C10 6 15 4 21 12M21 12l-4-1M21 12l1-4'), sv_acier: t('M5 21 7 8h10l2 13zM9 8V3h6v5M8 14h8M4 21h16'), sv_aero: t('M12 2c1 0 1.500 2 1.500 4v3l8 5v2l-8-2v5l3 2v1.500L12 21l-4.500 1.500V21l3-2v-5l-8 2v-2l8-5V6c0-2 .5-4 1.500-4z'), sv_electronique: t('M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4'),
    sv_medecine: t('M12 2v20M8 6c8 0 8 4 4 5s-4 5 1 6M8 6c-2 0-2-2 0-2'), sv_traductions: t('M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v14M6 9h3M6 12h3M15 9h3M15 12h3'), sv_imprimerie: t('M4 21V4h16v17M12 4v8M8 12h8M6 16h12v3H6zM2 21h20'), sv_microbes: t('M9 3h5M10 3v5l-5 2M14 3v3l3 3-4 4-4-4M7 21h11M12 21c6 0 8-5 5-9M6 16h8'), sv_chirurgie: t('M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'), sv_informatique: t('M9 9l6 6M4 9l5-5 4 4-5 5zM11 16l5-5 4 4-5 5zM5 15c0 2 2 4 4 4M2 15c0 4 3 7 7 7'),
  };
  document.querySelector('symbol').parentNode.insertAdjacentHTML('beforeend', Object.keys(DESSIN).map((k) => '<symbol id="i-' + k + '" viewBox="0 0 24 24"><g fill="none" stroke="#f4e9d2" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">' + DESSIN[k] + '</g></symbol>').join(''));
  const dessin = (id) => '<svg class="sd" viewBox="0 0 24 24">' + (DESSIN[id] || t('M4 5h16v14H4z')) + '</svg>';
  const U = UI, actions = U.actions, startPlace = U.startPlace, conseil = U.conseilCle, minus = (s) => s[0].toLowerCase() + s.slice(1);
  const nomDe = (k, id, p) => (k === 'b' ? (id === 'grandcairn' ? MERVEILLE_NOM[p.f] : bname(id, Math.max(p.era, BUILDINGS[id].era), p.f)) : k === 'u' ? UF(id, Math.max(p.era, UNITS[id].era), p.f).name : TECHS[id].name);
  const manqueMot = (S, s) => 'Savoir requis : « ' + TECHS[s].name + ' », ' + (S.count(S.human, 'universite') ? 'à l’université' : 'dans une université à bâtir');
  const listeDe = (id, p) => ['b', 'u', 't'].flatMap((k) => (SAVOIRS[id][k] || []).filter((x) => visible(k, x)).map((x) => [k, x]));
  const visible = (k, x) => { const S = G.S; return k === 'b' ? !(BUILDINGS[x].v > S.o.v) : k === 'u' ? !(UNITS[x].v > S.o.v) : true; };
  Object.assign(U, {
    universites() { const S = this.S; return [...S.blds.values()].filter((b) => b.o === S.human && b.t === 'universite'); },
    etatSavoir(id) { // fait, encours, pret, suite (le précédent manque), ere
      const S = this.S, p = this.me, T = TECHS[id]; return p.tech[id] === 2 ? 'fait' : p.tech[id] === 1 ? 'encours' : p.era < T.era ? 'ere' : T.req && p.tech[T.req] !== 2 ? 'suite' : 'pret';
    },
    actions(E) {
      const a = actions.call(this, E), S = this.S, p = this.me, e = E[0]; if (!S.univ || !e || e.o !== S.human) return a;
      if (S.sansMissile(p)) for (const q of a) if (/^armer/.test(q.id)) { q.off = manqueMot(S, VERROU_MISSILE); q.hot = false; }
      for (const q of a) { const k = /^fab/.test(q.id) ? 'u' : q.id[0], x = /^fab/.test(q.id) ? q.id.slice(3) : q.id.slice(1); if (k === 't' && SAVOIRS[x]) q.svg = x; if (q.off || !VERROU[k + ':' + x]) continue; const s = S.verrou(p, k, x); if (s) { q.off = manqueMot(S, s); q.hot = false; } }
      if (!e.u && e.p >= 1 && e.t === 'universite') a.unshift({ id: 'arbre', svg: 'savoir', label: 'Arbre', hot: true, name: 'Arbre des savoirs', desc: 'Tous les savoirs, les bâtiments et les technologies, époque par époque.', fn: () => this.savoirs() }); return a;
    },
    startPlace(t) { const S = this.S, s = S.verrou(this.me, 'b', t); if (s) { Snd.play('no'); return this.toast(manqueMot(S, s), 'bad', null, () => this.savoirs('sav', s)); } return startPlace.call(this, t); },
    conseilCle() { conseil.call(this); const S = this.S, p = this.me; if (S.univ && p.era >= ERE_UNIV && !this.universites().length) this.toast('Bâtis l’université : ses savoirs ouvrent de nouveaux bâtiments, unités et technologies', 'good', null, () => this.savoirs()); },
    savoirAcquis(id) { const p = this.me, L = listeDe(id, p).map(([k, x]) => minus(nomDe(k, x, p))); this.toast(TECHS[id].name + ' : savoir acquis' + (L.length ? '. Tu peux développer : ' + L.slice(0, 3).join(', ') + (L.length > 3 ? '…' : '') : ''), 'good', null, () => this.savoirs('sav', id)); },
    chercher1(id) { // lance un savoir dans l'université la moins occupée
      const S = this.S, L = this.universites().filter((b) => b.p >= 1); if (!L.length) return; const b = L.reduce((x, y) => (y.q.length < x.q.length ? y : x)), c = S.cost(this.me, 'tech', id); this.res(this.tente(c, 'decouvrir', b.id, id), c);
    },
    batirUniv() { // un villageois libre s'en charge
      const S = this.S; this.ferme(); const V = [...S.units.values()].filter((u) => u.o === S.human && u.t === 'colon'); if (!V.length) return this.toast('Aucun villageois disponible', 'bad'); const u = V.find((q) => q.ord.k === 'idle') || V.find((q) => q.ord.k === 'gather') || V[0]; this.setSel([u.id]); this.startPlace('universite');
    },
    ferme() { clearInterval(this.svI); this.svI = 0; this.close(); },
    /* ---------- l'arbre ---------- */
    savoirs(vue = 'sav', choix) {
      const S = this.S; if (!S.univ) return; this.sv = { vue, id: choix || Object.keys(SAVOIRS).find((k) => this.etatSavoir(k) === 'encours') || Object.keys(SAVOIRS).find((k) => this.etatSavoir(k) === 'pret') || Object.keys(SAVOIRS).pop(), sig: '' };
      const b = this.modal('<div class="sv"><div class="svt"><h2>Arbre des savoirs</h2><button class="sq" data-x aria-label="Fermer">' + ic('x') + '</button></div><div class="svo">' + [['sav', 'Savoirs'], ['bat', 'Bâtiments'], ['tec', 'Technologies']].map(([k, n]) => '<button data-o="' + k + '">' + n + '</button>').join('') + '</div><div class="svc"></div><div class="svd"></div></div>', () => this.ferme());
      b.onclick = (e) => {
        const q = e.target.closest('button'), d = q && q.dataset; if (!q) return; if ('x' in d) return this.ferme(); Snd.play('tap');
        if (d.o) { this.sv.vue = d.o; this.sv.id = ''; this.sv.sig = ''; } else if (d.go) { this.chercher1(d.go); } else if ('bu' in d) return this.batirUniv(); else if (d.s) { if (d.s.slice(0, 2) === 's:') { this.sv.vue = 'sav'; this.sv.id = d.s.slice(2); } else this.sv.id = d.s; } this.dessineArbre();
      };
      this.dessineArbre(true); clearInterval(this.svI); this.svI = setInterval(() => { if ($('modal').hidden || !$('modal').querySelector('.sv')) { clearInterval(this.svI); return; } this.dessineArbre(); }, 500); // en ligne, la partie continue derrière
    },
    dessineArbre(debut) {
      const S = this.S, p = this.me, V = this.sv, m = $('modal'), C = m.querySelector('.svc'), D = m.querySelector('.svd'); if (!C) return; const U0 = this.universites(), pret = U0.some((b) => b.p >= 1);
      const file = {}; for (const b of U0) b.q.forEach((q, i) => { if (q.k === 'tech') file[q.id] = i ? 0 : q.t / q.T; });
      const sig = [V.vue, V.id, p.era, pret, U0.length, Object.keys(SAVOIRS).map((k) => p.tech[k] || 0).join(''), Object.keys(p.tech).filter((k) => p.tech[k] === 2).length, V.id && SAVOIRS[V.id] ? Object.entries(S.cost(p, 'tech', V.id)).map(([k, v]) => +(p[k] >= v)).join('') : ''].join();
      if (sig !== V.sig) {
        V.sig = sig; m.querySelectorAll('[data-o]').forEach((q) => { q.classList.toggle('on', q.dataset.o === V.vue); q.setAttribute('aria-pressed', q.dataset.o === V.vue); });
        const y = V.der === V.vue ? C.scrollTop : 0; V.der = V.vue; C.innerHTML = V.vue === 'sav' ? this.pageSavoirs() : V.vue === 'bat' ? this.pageBatiments() : this.pageTechnos(); C.scrollTop = y; D.innerHTML = this.ficheArbre(pret, U0.length);
        if (debut) { const o = C.querySelector('.choisi'); if (o) C.scrollTop = Math.max(0, o.getBoundingClientRect().top - C.getBoundingClientRect().top - 90); }
      }
      for (const q of C.querySelectorAll('[data-pg]')) q.style.width = Math.round((file[q.dataset.pg] || 0) * 100) + '%';
    },
    pageSavoirs() {
      const p = this.me, V = this.sv, B = Object.keys(BRANCHES); let h = '<div class="svg4 tetes">' + B.map((b) => '<b>' + BRANCHES[b] + '</b>').join('') + '</div>';
      for (let e = ERE_UNIV; e < ERAS.length; e++) h += '<p class="sve' + (e === p.era ? ' ici' : '') + '">' + ERAS[e].name + (e === p.era ? ', ton époque' : '') + '</p><div class="svg4">' + B.map((b) => { const id = Object.keys(SAVOIRS).find((k) => TECHS[k].sav === b && TECHS[k].era === e); if (!id) return '<i></i>'; const s = this.etatSavoir(id); return '<button class="svn ' + s + (V.id === id ? ' choisi' : '') + (TECHS[id].req ? ' lie' : '') + '" data-s="' + id + '">' + dessin(id) + '<span>' + TECHS[id].name + '</span>' + (s === 'fait' ? '<em>' + ic('ok') + '</em>' : s === 'ere' || s === 'suite' ? '<em>' + ic('cadenas') + '</em>' : '') + (s === 'encours' ? '<u><s data-pg="' + id + '"></s></u>' : '') + '</button>'; }).join('') + '</div>'; return h;
    },
    puce(k, x, o = {}) { // une case de bâtiment, d'unité ou de technologie
      const S = this.S, p = this.me, D = { b: BUILDINGS, u: UNITS, t: TECHS }[k][x], v = S.verrou(p, k, x), fait = k === 't' ? p.tech[x] === 2 : k === 'b' && S.count(p.i, x) > 0, st = fait ? 'fait' : p.era < D.era ? 'ere' : v ? 'suite' : 'pret', img = k === 't' ? '' : G.R.icons[k + '_' + x];
      return '<button class="svp ' + st + (this.sv.id === k + ':' + x ? ' choisi' : '') + '" data-s="' + k + ':' + x + '">' + (img ? '<img alt="" src="' + img + '">' : ic('tech')) + '<span>' + nomDe(k, x, p) + (o.ere ? '<small>' + ERAS[D.era].short + '</small>' : VERROU[k + ':' + x] && o.sav !== 0 ? '<small>' + TECHS[VERROU[k + ':' + x]].name + '</small>' : '') + '</span>' + (fait ? '<em>' + ic('ok') + '</em>' : st !== 'pret' ? '<em>' + ic('cadenas') + '</em>' : '') + '</button>';
    },
    batsArbre() { const S = this.S, p = this.me; return Object.keys(BUILDINGS).filter((t) => { const D = BUILDINGS[t]; return !(D.v > S.o.v) && !D.mobile && (D.cle !== 'charbon' || p.era < 7); }); },
    pageBatiments() { // les structures, rangées par l'époque où elles apparaissent
      const p = this.me, L = this.batsArbre(); return ERAS.map((E, e) => { const q = L.filter((t) => BUILDINGS[t].era === e); return q.length ? '<p class="sve' + (e === p.era ? ' ici' : '') + '">' + E.name + (e === p.era ? ', ton époque' : '') + '</p><div class="svl">' + q.map((t) => this.puce('b', t)).join('') + '</div>' : ''; }).join('');
    },
    pageTechnos() { // les recherches, par bâtiment, chaque suite dans l'ordre
      const S = this.S, p = this.me, ok = (t) => { const T = TECHS[t]; return !T.sav && !(T.neuf && !S.cles) && !(T.evol && !S.evol) && !(T.petr && !S.petr) && !(T.prof && !S.prof) && !(T.large && !S.aDuLarge()); }, L = Object.keys(TECHS).filter(ok), lignes = (t, d = []) => { const F = L.filter((x) => TECHS[x].req === t), l = [...d, t]; return F.length ? F.flatMap((x, i) => lignes(x, i ? [t] : l)) : [l]; }; // une suite par ligne ; une deuxième branche repart de la recherche commune
      return this.batsArbre().map((b) => { const R = L.filter((t) => TECHS[t].at === b && !(TECHS[t].req && L.includes(TECHS[t].req))); return R.length ? '<p class="sve bt"><img alt="" src="' + G.R.icons['b_' + b] + '">' + nomDe('b', b, p) + '</p>' + R.sort((x, y) => TECHS[x].era - TECHS[y].era).flatMap((t) => lignes(t)).map((l) => '<div class="svl ch">' + l.map((x) => this.puce('t', x, { ere: 1 })).join('<i>' + ic('walk') + '</i>') + '</div>').join('') : ''; }).join('');
    },
    ficheArbre(pret, n) { // la fiche de ce qui est choisi, en bas ou à droite
      const S = this.S, p = this.me, id = this.sv.id, savBtn = (s) => '<button class="btn" data-s="s:' + s + '">Voir le savoir « ' + TECHS[s].name + ' »</button>';
      if (!id) return '<p>' + (this.sv.vue === 'bat' ? 'Touche un bâtiment pour voir ses noms d’époque en époque et ce qu’il demande.' : 'Touche une technologie pour voir son effet et ce qu’elle demande.') + '</p>';
      if (SAVOIRS[id]) {
        const T = TECHS[id], s = this.etatSavoir(id), c = S.cost(p, 'tech', id), L = listeDe(id, p); let b = '';
        if (s === 'fait') b = '<p class="ok">Savoir acquis</p>'; else if (s === 'encours') b = '<p class="ok">Recherche en cours</p>'; else if (s === 'ere') b = '<p class="no">Époque requise : ' + ERAS[T.era].name + '</p>'; else if (s === 'suite') b = '<p class="no">Cherche d’abord « ' + TECHS[T.req].name + ' »</p>'; else if (pret) b = '<button class="btn go" data-go="' + id + '">Rechercher<span class="co">' + costH(c, p) + '</span></button>'; else if (n) b = '<p class="no">Ton université est en chantier</p>'; else b = '<button class="btn go" data-bu>Bâtir l’université<span class="co">' + costH(S.cost(p, 'b', 'universite'), p) + '</span></button>';
        return '<h3>' + T.name + '</h3><p>' + T.desc + (p.era > T.era && s !== 'fait' ? ' Époque passée : moitié prix.' : '') + '</p>' + b + (L.length ? '<h4>Permet de développer</h4><div class="svl">' + L.map(([k, x]) => this.puce(k, x, { sav: 0 })).join('') + '</div>' : '<p class="sm">Ouvre la voie au savoir suivant.</p>');
      }
      const k = id[0], x = id.slice(2), D = { b: BUILDINGS, u: UNITS, t: TECHS }[k][x], v = VERROU[k + ':' + x], c = S.cost(p, k === 't' ? 'tech' : k, x), T = [];
      if (p.era < D.era) T.push('Époque requise : ' + ERAS[D.era].name); if (k === 't') { T.push('Se développe dans : ' + nomDe('b', D.at, p)); if (D.req && p.tech[x] !== 2) T.push('Après « ' + TECHS[D.req].name + ' »'); } if (k === 'u') T.push('Se forme dans : ' + nomDe('b', (x === 'sam' || x === 'lanceur') && S.o.v >= V_TERRE ? 'basemil' : D.from, p));
      let h = '<h3>' + nomDe(k, x, p) + '</h3><p>' + (k === 'b' ? descBat(x, p.era) : D.desc) + '</p>' + (p.tech[x] === 2 && k === 't' ? '<p class="ok">Déjà développée</p>' : '<p class="co">' + costH(c, p) + '</p>') + T.map((q) => '<p class="sm">' + q + '</p>').join('');
      if (k === 'b' && x !== 'grandcairn') { const noms = []; for (let e = D.era; e < ERAS.length; e++) { const q = bname(x, e, p.f); if (!noms.length || noms[noms.length - 1][1] !== q) noms.push([e, q]); } if (noms.length > 1) h += '<h4>Son évolution</h4><ol class="evo">' + noms.map(([e, q]) => '<li' + (e <= p.era && !(noms.some(([f]) => f > e && f <= p.era)) ? ' class="ici"' : '') + '><i>' + ERAS[e].short + '</i>' + q + '</li>').join('') + '</ol>'; }
      return h + (v ? (p.tech[v] === 2 ? '<p class="ok">Permis par « ' + TECHS[v].name + ' »</p>' : savBtn(v)) : '');
    },
  });
  const b = $('b-sav'); b.onclick = () => { Snd.play('tap'); UI.savoirs(); }; const top = U.top; U.top = function () { const r = top.call(this), S = this.S; b.hidden = !S.univ; const n = !b.hidden && this.universites().some((q) => q.p >= 1 && !q.q.length) ? Object.keys(SAVOIRS).filter((k) => this.etatSavoir(k) === 'pret').length : 0; $('savn').textContent = n || ''; return r; };
}
