/* European Empire — ordinateur et tablette : souris, raccourcis clavier, groupes d'unités, curseurs, écran. Le tactile du téléphone est dans ui.js. */
'use strict';
const GRILLE = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB']; // places physiques des touches : même dessin sur tous les claviers
const BANDE = 60; // hauteur, en points, des zones du haut et du bas qui font monter et descendre la vue
const CLAVIERS = ['AZERTQSDFGWXCVB', 'QWERTASDFGZXCVB', 'QWERTASDFGYXCVB'];
const svgCur = (d, x, y, rep) => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" stroke="#1a0c15" stroke-width="1.600" stroke-linejoin="round">' + d + '</svg>') + '") ' + x + ' ' + y + ', ' + rep;
const MANCHE = '<path fill="#a8713c" d="m5 27 14-15 2.500 2.500L7.500 29.500z"/>';
const CURSEURS = {
  '': svgCur('<path fill="#f4e9d2" d="M4 3v21l5.500-5 3.700 8.500 4-1.800-3.700-8.200H21z"/>', 4, 3, 'default'),
  main: svgCur('<path fill="#ffd05a" d="M4 3v21l5.500-5 3.700 8.500 4-1.800-3.700-8.200H21z"/>', 4, 3, 'pointer'),
  epee: svgCur('<path fill="#e8edf0" d="M3 3h5l14 14-4.500 4.500L3.500 7.500z"/><path fill="#d2442c" d="m14 23 9-9 2.500 2.500-3 3 6 6-3 3-6-6-3 3z"/>', 3, 3, 'crosshair'),
  hache: svgCur(MANCHE + '<path fill="#dfe6ea" d="M12 5c6-3 13 0 16 6-3 1-6 1-8 5l-6-6c1-2 0-3-2-5z"/>', 6, 6, 'pointer'),
  pioche: svgCur(MANCHE + '<path fill="#c9d3d9" d="M8 5c8-3 18 2 20 18-3-6-6-9-9-11S12 7 8 5z"/>', 6, 6, 'pointer'),
  marteau: svgCur(MANCHE + '<path fill="#c9d3d9" d="m12 9 7-6 9 9-6 7z"/>', 6, 6, 'pointer'),
  faucille: svgCur('<path fill="#e8edf0" d="M12 21C3 14 8 3 19 3c7 0 11 6 9 11-2-5-6-7-10-6-6 1-7 7-3 11z"/><path fill="#a8713c" d="m11 19 5 3-5 8-4-3z"/>', 8, 6, 'pointer'),
  fanion: svgCur('<path fill="#a8713c" d="M5 3h3v26H5z"/><path fill="#ffd05a" d="M8 4h18l-5 5.500 5 5.500H8z"/>', 6, 28, 'pointer'),
  pose: 'crosshair',
};
const MAC = /Mac/.test(navigator.platform || '') && !(navigator.maxTouchPoints > 1);
const clicCtrl = (e) => MAC && e.button === 2 && e.ctrlKey && /Firefox/.test(navigator.userAgent) && UI.mode?.k === 'place'; // sur Mac, Firefox donne Ctrl et clic pour un clic droit
Object.assign(UI, {
  grp: {}, tenue: false, lettres: CLAVIERS[0], souris: false, sx: -1, sy: -1, sb: false, sorti: 0, sv: 0, hd: 0,
  /* ---------- type d'écran ---------- */
  ecran() { // pc : souris et grand écran ; tab : grand écran tactile ; sinon téléphone
    const w = innerWidth, h = innerHeight, fin = matchMedia('(hover:hover) and (pointer:fine)').matches || this.souris, pc = fin && w >= 900 && h >= 560, tab = !pc && Math.min(w, h) >= 600, c = document.documentElement.classList;
    if (G.pc !== pc || G.tab !== tab) { G.pc = pc; G.tab = tab; c.toggle('pc', pc); c.toggle('tab', tab); this.sig = ''; this.gh = null; }
  },
  pointeur(e) { const s = e.pointerType === 'mouse'; if (s === this.souris) return; this.souris = s; document.documentElement.classList.toggle('souris', s); this.ecran(); },
  /* ---------- raccourcis ---------- */
  clavierInit() {
    const m = G.store('clavier'); if (CLAVIERS.includes(m)) this.lettres = m; else if (!/^fr/i.test(navigator.language || 'fr')) this.lettres = CLAVIERS[1];
    try { navigator.keyboard.getLayoutMap().then((l) => { const s = GRILLE.map((k) => (l.get(k) || '').toUpperCase()).join(''); if (s.length === 15) { this.lettres = s; this.sig = ''; } }, () => {}); } catch (_) { /* non proposé par ce navigateur : on apprend la disposition à l'usage */ }
    addEventListener('keydown', (e) => this.touche(e)); addEventListener('keyup', (e) => { G.keys.delete(e.key.toLowerCase()); if ((e.key === 'Control' || e.key === 'Meta') && !e.ctrlKey && !e.metaKey) this.lache(); }); addEventListener('blur', () => { this.lache(); G.keys.clear(); this.sx = -1; this.sorti = 0; });
    addEventListener('resize', () => this.ecran()); addEventListener('pointerdown', (e) => this.pointeur(e), true); addEventListener('pointermove', (e) => { this.pointeur(e); if (e.pointerType === 'mouse') { this.sx = e.clientX; this.sy = e.clientY; this.sb = !!e.target.closest?.('button,#panel,#mini'); this.sorti = 0; } }, true);
    document.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && this.sx >= 0 && e.clientX > 0 && e.clientX < innerWidth - 1) { this.sv = Math.min(e.clientY, this.sy) <= BANDE ? 1 : Math.max(e.clientY, this.sy) >= innerHeight - 1 - BANDE ? -1 : 0; this.sorti = this.sv ? performance.now() + 1500 : 0; } this.sx = -1; }); this.ecran();
    const cv = $('c'); cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !G.live()) return; if (this.mode?.k === 'place' && !e.buttons && !(BUILDINGS[this.mode.t].wall && this.mode.trace)) this.movePlace(G.R.ground3(e.clientX, e.clientY), true); const n = performance.now(); if (n - (this.ht || 0) > 90 && !e.buttons) { this.ht = n; this.curseur(e.clientX, e.clientY); } });
    $('grp').onclick = (e) => { const b = e.target.closest('button'); if (!b || this.gl) { this.gl = 0; return; } if (b.dataset.n === '+') { const n = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((q) => !this.vivants(q).length); if (n) this.formeGroupe(n); } else this.groupe(+b.dataset.n); };
    let gt = 0; $('grp').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); clearTimeout(gt); this.gl = 0; if (b && +b.dataset.n) gt = setTimeout(() => { this.gl = 1; this.formeGroupe(+b.dataset.n); }, 480); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('grp').addEventListener(t, () => clearTimeout(gt));
  },
  lache() { const m = this.mode; if (m?.k === 'place' && m.tenu && !m.trace && !this.appui) { this.finPose(); this.panel(); } }, // Ctrl ou Cmd relâché après une pose : on range le bâtiment, sauf au milieu d'un clic
  apprend(e) { // la lettre reçue trahit la disposition du clavier
    const i = GRILLE.indexOf(e.code), l = e.key.toUpperCase(); if (i < 0 || !/^[A-Z]$/.test(l) || this.lettres[i] === l) return; const c = CLAVIERS.find((q) => q[i] === l); if (c) { this.lettres = c; G.store('clavier', c); this.sig = ''; this.panel(); }
  },
  touche(e) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) { if (e.key === 'Escape') e.target.blur(); return; }
    if (!G.live()) { if (e.key === 'Escape' && !$('modal').hidden && this.escape) this.escape(); else if (e.key === 'Escape' && !$('talk').hidden) this.hang(); return; }
    const k = e.key.toLowerCase(), c = e.code, ctrl = e.ctrlKey || e.metaKey, m = /^Digit([1-9])$/.exec(c); G.keys.add(k); if (e.altKey) return;
    if (m) { if (ctrl) { e.preventDefault(); this.formeGroupe(+m[1]); } else this.groupe(+m[1], e.shiftKey); return; }
    if (ctrl) { if (k === 'a') { e.preventDefault(); $('b-army').click(); } return; }
    if (k === 'escape') { if (this.mode) this.endPlace(false); else if (this.fam) this.ouvre(''); else if (this.sel.size) this.setSel([]); else this.pause(); return; }
    if (k === 'enter' && this.mode?.k === 'place') { e.preventDefault(); this.endPlace(true, e.shiftKey); return; }
    if (k === 'tab') { e.preventDefault(); if (!$('tabs').hidden) { const T = [...$('tabs').children], i = T.findIndex((b) => b.className === 'on'); (T[(i + (e.shiftKey ? T.length - 1 : 1)) % T.length] || T[0]).click(); } return; }
    if (k === 'delete' || k === 'backspace') { e.preventDefault(); this.bin(); return; }
    if (k === 'pageup' || k === 'pagedown') { G.R.view.d *= k === 'pageup' ? 0.88 : 1.14; e.preventDefault(); return; }
    this.apprend(e); const i = GRILLE.indexOf(c); if (i >= 0) { if (!e.repeat && !$('panel').hidden && this.acts[i]) { this.fois = e.shiftKey ? 5 : 1; this.act(i); this.fois = 1; const b = $('cmd').children[i]; if (b) { b.classList.add('vif'); setTimeout(() => b.classList.remove('vif'), 130); } } return; }
    const b = { ' ': 'b-home', h: 'b-home', '.': 'b-idle', i: 'b-idle', o: 'b-army', p: 'b-pause', m: 'b-dip', k: 'b-carte' }[k]; if (b) { e.preventDefault(); if (!e.repeat) $(b).click(); } else if (k === 'l') G.full();
  },
  /* ---------- groupes ---------- */
  vivants(n) { const a = (this.grp[n] || []).filter((i) => this.S.get(i)); if (this.grp[n] && a.length !== this.grp[n].length) { if (a.length) this.grp[n] = a; else delete this.grp[n]; } return a; },
  formeGroupe(n) { const a = this.ents().filter((e) => e.o === this.S.human).map((e) => e.id); if (!a.length) return this.toast('Choisis d’abord des unités, puis forme le groupe', 'non'); this.grp[n] = a; Snd.play('tap'); this.toast('Groupe ' + n + ' formé : ' + a.length + (a.length > 1 ? ' unités' : ' unité'), 'non'); this.groupes(); },
  groupe(n, ajoute) {
    const a = this.vivants(n); if (!a.length) return; const t = performance.now(), deux = this.gn === n && t - this.gt < 420; this.gn = n; this.gt = t; this.setSel(ajoute ? [...new Set([...this.sel, ...a])] : a);
    if (deux) { const u = a.map((i) => this.S.get(i)); G.look(u.reduce((s, q) => s + q.x, 0) / u.length, u.reduce((s, q) => s + q.z, 0) / u.length); }
  },
  groupes() { // pastilles à droite : toucher pour choisir, deux fois pour y aller, appui long pour remplacer par la sélection
    const g = $('grp'); const tel = !G.pc && !G.tab, L = []; for (let n = 1; n < 10; n++) { const a = this.vivants(n); if (a.length) { const c = {}; a.forEach((i) => { const t = this.S.get(i); c[t.t] = (c[t.t] || 0) + 1; }); const t = Object.keys(c).sort((x, y) => c[y] - c[x])[0]; L.push([n, (UNITS[t] ? 'u_' : 'b_') + t, a.length, a.every((i) => this.sel.has(i)) && a.length === this.sel.size]); } }
    const plus = !G.pc && L.length < (tel ? 5 : 9) && (!tel || this.mine().filter(gardien).length > 1) && this.mine().length > 0 && !L.some((q) => q[3]), h = L.join('|') + plus; if (h === this.gh) return; this.gh = h;
    g.innerHTML = L.map(([n, ic_, k, on]) => '<button data-n="' + n + '" class="' + (on ? 'on' : '') + '" aria-label="Groupe ' + n + ', ' + k + '"><img alt="" src="' + (G.R.icons[ic_] || '') + '"><b>' + n + '</b><i>' + k + '</i></button>').join('') + (plus ? '<button data-n="+" class="pl" aria-label="Former un groupe avec la sélection">+</button>' : '');
  },
  /* ---------- souris ---------- */
  curseur(x, y) {
    const S = this.S, m = this.mode, st = $('c').style; let c = ''; if (m) c = m.k === 'rally' ? 'fanion' : 'pose';
    else {
      const M = this.mine(), h = G.R.pick(x, y, 18), e = h.e, col = M.some((u) => u.t === 'colon'), atk = M.some((u) => UD(u).atk && u.t !== 'colon') || (col && M.every((u) => u.t === 'colon'));
      if (e && e.o !== S.human) c = M.length && atk && S.foe(e.o, S.human) ? 'epee' : 'main'; else if (e) c = col && !e.u && (e.p < 1 || e.hp < S.maxHp(e) - 1) ? 'marteau' : col && e.t === 'champ' ? 'faucille' : 'main';
      else if (h.r && (col || (h.r.kind === 'tree' && M.some((u) => u.t === 'abatteuse'))) && h.r.kind !== 'fish') c = { tree: 'hache', gold: 'pioche', stone: 'pioche' }[h.r.kind] || 'faucille'; else if (h.r && h.r.kind === 'fish' && M.some((u) => u.t === 'pecheur')) c = 'faucille';
    }
    if (c !== this.cc) { this.cc = c; st.cursor = CURSEURS[c]; }
  },
  bord(dt) { // la vue glisse quand la souris touche le bord de l'écran ; en haut et en bas, la zone est large, et sortir de la fenêtre par là ne l'arrête pas aussitôt
    if (!this.souris || !G.opt.bord || !document.hasFocus()) return; const w = innerWidth, h = innerHeight, b = 5, n = performance.now(); if (this.appui || n < (this.calme || 0)) return; /* on ne fait pas glisser la vue sous un clic */ if (this.sx < 0) { if (n < this.sorti) G.pan(0, this.sv * 760 * dt); return; }
    const x = this.sx <= b ? 1 : this.sx >= w - 1 - b ? -1 : 0; let y = this.sy <= b ? 1 : this.sy >= h - 1 - b ? -1 : 0;
    const m = Math.min(this.sy, h - 1 - this.sy); if (y || m > BANDE || this.sb) this.hd = 0; else { this.hd = this.hd || n; if (n - this.hd > (this.cc && !this.mode ? 450 : 120)) y = (this.sy < h / 2 ? 1 : -1) * clamp(1.25 - m / BANDE, 0.35, 1); } // de plus en plus vite vers le bord ; un simple passage, un bouton, le panneau ou la mini-carte ne déclenche rien
    if (x || y) G.pan(x * 760 * dt, y * 760 * dt);
  },
  zoom(e) { const v = G.R.view, d0 = v.d, k = Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * 0.0012), d1 = clamp(d0 * k, 6.5, G.R.dmax()), g = G.R.ground3(e.clientX, e.clientY); if (Math.hypot(g.x - v.x, g.z - v.z) < d0 * 3) { v.x += (g.x - v.x) * (1 - d1 / d0); v.z += (g.z - v.z) * (1 - d1 / d0); } v.d = d1; },
  /* ---------- application pour ordinateur ---------- */
  async appli() { // bouton d'installation, seulement là où l'application Claude pour ordinateur le propose
    try { const d = await window.claude?.use?.('desktop'); if (!d) return; if (d.app) { d.app.dock.setIcon(icone()).catch(() => {}); return; } const s = await d.install.state(); if (s === 'available' || (s === 'installed' && d.install.open)) { this.inst = { s, d }; if (G.state === 'menu' && $('m-i')) G.home(); } } catch (_) { /* ailleurs, rien à proposer */ }
  },
});
function icone() { // écu doré sur fond prune
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 256; x.fillStyle = '#2b1521'; x.beginPath(); x.roundRect(0, 0, 256, 256, 54); x.fill();
  const e = (k, f) => { x.fillStyle = f; x.beginPath(); x.moveTo(128 - 74 * k, 128 - 80 * k); x.lineTo(128 + 74 * k, 128 - 80 * k); x.lineTo(128 + 74 * k, 128 + 8 * k); x.quadraticCurveTo(128 + 66 * k, 128 + 66 * k, 128, 128 + 98 * k); x.quadraticCurveTo(128 - 66 * k, 128 + 66 * k, 128 - 74 * k, 128 + 8 * k); x.fill(); }; e(1.08, '#ffd05a'); e(0.95, '#1f56e0');
  x.fillStyle = '#ffd05a'; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, u = 128 + Math.sin(a) * 45, v = 122 - Math.cos(a) * 45; x.beginPath(); for (let k = 0; k < 10; k++) { const r = k & 1 ? 4.6 : 11, b = (k / 10) * Math.PI * 2; x.lineTo(u + Math.sin(b) * r, v - Math.cos(b) * r); } x.fill(); } return c.toDataURL('image/png');
}
