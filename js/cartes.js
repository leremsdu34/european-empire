/* European Empire — les deux cartes de l'interface : la mini-carte du coin et la carte des ressources. Affichage seul, aucune règle du jeu. */
'use strict';
const VIF = { 0x1f56e0: '#2f86ff', 0xd4201c: '#ff2a1f', 0xf0b414: '#ffd60a', 0x8434c8: '#b44dff', 0x0f9a48: '#12e05c', 0x18c0c8: '#1ff0ff', 0xf27412: '#ff8a14', 0xee6cb4: '#ff7ac8' }; // couleurs des joueurs, avivées pour les points des cartes
const vif = (o) => VIF[TEAM[o].hex] || '#' + TEAM[o].hex.toString(16).padStart(6, '0');
const GISE = { fer: '#ff6b35', charbon: '#17161a', petrole: '#9a4dff', gold: '#ffcf2e', uranium: '#b6e13a' };
const rgbN = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
const connuG = (S, q) => !S.connu || S.connu(q); // un gisement qui se prospecte reste caché tant qu'il n'est pas découvert
const toileCarte = (c) => { // toile à la finesse de l'écran ; renvoie [contexte, largeur, hauteur] en points d'écran
  const w = c.clientWidth || 116, h = c.clientHeight || w, k = Math.min(3, window.devicePixelRatio || 1), W = Math.round(w * k), H = Math.round(h * k); if (c.width !== W) c.width = W; if (c.height !== H) c.height = H; const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); return [x, w, h, k];
};
/* fond : une case du monde par point. T : couleurs par nature de case */
const FOND_MINI = { nuit: [38, 45, 62], eau: [46, 142, 186], sol: [138, 178, 84], tree: [50, 112, 48], gold: [255, 212, 60], stone: [222, 228, 232], berry: [236, 70, 116], fish: [150, 232, 246], sombre: 0.7 };
const FOND_RES = { nuit: [30, 34, 48], eau: [58, 112, 146], sol: [150, 158, 116], tree: [38, 122, 44], sombre: 0.86 };
function fondCarte(S, m, T, bois = true) {
  const W = S.world, n = S.n; if (!m || m.S !== S) { const b = document.createElement('canvas'); b.width = b.height = n; const i = b.getContext('2d').createImageData(n, n); m = { S, b, i, d: new Uint32Array(i.data.buffer) }; }
  const P = {}; for (const k in T) if (k !== 'sombre') { const [r, g, b] = T[k], s = T.sombre; P[k] = [0, rgbN(r * s, g * s, b * s), rgbN(r, g, b)]; } const nuit = rgbN(...T.nuit), d = m.d, vis = S.vis, res = W.res, at = W.resAt, eau = W.water;
  for (let k = 0; k < n * n; k++) { const v = vis[k]; if (!v) { d[k] = nuit; continue; } const r = at[k], R = r ? res[r].kind : ''; d[k] = ((R && P[R] && (bois || R !== 'tree') ? P[R] : 0) || (eau[k] ? P.eau : P.sol))[v]; }
  m.b.getContext('2d').putImageData(m.i, 0, 0); return m;
}
function cadreVue(x, X, Y, g, dans) { // ce que montre l'écran, au sol : cadre jaune cerné de noir, jamais trop petit pour être vu
  const R = G.R, v = R.view, w = R.w, h = R.h, o = [X(v.x, v.z), Y(v.x, v.z)], D = v.d * 2.2, c0 = R.ground3(w / 2, h / 2); let P = [[0, 0], [w, 0], [w, h], [0, h]].map(([a, b]) => { const q = R.ground3(a, b); let e = q.x - c0.x, f = q.z - c0.z; const m = Math.hypot(e, f); if (!(m < D)) { const k = m > 0 && m < 1e9 ? D / m : 0; e *= k; f *= k; } return [X(v.x + e, v.z + f), Y(v.x + e, v.z + f)]; });
  const t = Math.max(...P.map((p) => Math.abs(p[0] - o[0])), ...P.map((p) => Math.abs(p[1] - o[1]))), min = 8.5 * g, petit = !(t > min); if (petit) P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [o[0] + a * min, o[1] + b * min]);
  if (dans) { const [c, r] = dans, e = o[0] - c, f = o[1] - c, m = Math.hypot(e, f); if (m > r) { const k = r / m - 1; P = P.map((p) => [p[0] + e * k, p[1] + f * k]); o[0] += e * k; o[1] += f * k; } } // hors du rond : le repère reste au bord
  x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); if (petit) for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { x.moveTo(o[0] + a * min, o[1] + b * min); x.lineTo(o[0] + a * min * 1.65, o[1] + b * min * 1.65); }
  x.fillStyle = '#fff04a26'; x.fill(); x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = '#10131c'; x.lineWidth = 4 * g; x.stroke(); x.strokeStyle = '#fff04a'; x.lineWidth = 2 * g; x.stroke();
}
const batVu = (S, b) => b.o === S.human || b.seen, uniteVue = (S, u) => u.o === S.human || (S.sees(u.x, u.z) && S.detecte(u, S.human));

Object.assign(UI, {
  /* ---------- mini-carte : tout ce qui compte a une taille fixe à l'écran, quelle que soit la grandeur du monde ---------- */
  mz: 1, mdoigts: new Map(), // agrandissement, et doigts posés dessus
  mcentre() { // milieu de la mini-carte : le monde entier, ou l'endroit regardé dès qu'on agrandit ; il ne bouge pas sous le doigt
    const S = this.S, n = S.n, v = G.R.view; if (this.mS !== S) { this.mS = S; this.mz = 1; this.mc = null; } if (!this.mc || !this.mdoigts.size) this.mc = this.mz > 1 ? { x: v.x, z: v.z } : { x: n / 2, z: n / 2 }; return this.mc;
  },
  mvise(e) { const r = $('mini').getBoundingClientRect(), c = this.mcentre(), y = G.R.view.yaw, k = this.S.n / r.width / this.mz, a = (e.clientX - r.left - r.width / 2) * k, b = (e.clientY - r.top - r.height / 2) * k; return { x: c.x + a * Math.cos(y) + b * Math.sin(y), z: c.z - a * Math.sin(y) + b * Math.cos(y) }; },
  mzoom(k) { this.mcentre(); const z = clamp(this.mz * k, 1, Math.max(4, this.S.n / 40)); this.mz = z; this.mc = null; this.mini(); },
  mini() {
    const S = this.S, W = S.world, n = S.n, v = G.R.view, y = v.yaw, [x, Z] = toileCarte($('minic')), C = this.mcentre(), s = Z / n * this.mz, e = Z / 116, g = Math.pow(e, 0.6) * Math.min(1.5, Math.pow(this.mz, 0.2)), cs = Math.cos(y), sn = Math.sin(y), H = S.human, vu = (q) => S.vis[Math.floor(q.z) * n + Math.floor(q.x)];
    $('mz-').disabled = this.mz <= 1; $('mz+').disabled = this.mz >= Math.max(4, n / 40) - 0.01;
    { const b = $('b-vue'); b.hidden = Math.abs(v.yaw - v.yaw0) + Math.abs(v.inc) < 0.05; b.firstElementChild.style.transform = 'rotate(' + v.yaw + 'rad)'; }
    this.mb = fondCarte(S, this.mb, FOND_MINI); x.fillStyle = '#1b2231'; x.fillRect(0, 0, Z, Z);
    const monde = () => { x.save(); x.translate(Z / 2, Z / 2); x.rotate(y); x.scale(s, s); x.translate(-C.x, -C.z); }, X = (a, b) => Z / 2 + ((a - C.x) * cs - (b - C.z) * sn) * s, Y = (a, b) => Z / 2 + ((a - C.x) * sn + (b - C.z) * cs) * s, rond = (a, b, r) => { const p = X(a, b), q = Y(a, b); x.moveTo(p + r, q); x.arc(p, q, r, 0, 7); };
    monde(); x.imageSmoothingEnabled = false; x.drawImage(this.mb.b, 0, 0);
    const B = [...S.blds.values()].filter((b) => batVu(S, b)), c = (b, d) => { const t = BUILDINGS[b.t].wall ? 1 : Math.max(b.s, 3 * g / s); x.fillRect(b.x - t / 2 - d, b.z - t / 2 - d, t + 2 * d, t + 2 * d); };
    x.fillStyle = '#10131c'; for (const b of B) if (!BUILDINGS[b.t].wall) c(b, 0.7 / s); for (const b of B) { x.fillStyle = vif(b.o); c(b, 0); } zonesMini(S, this.sel, x); x.restore();
    if (S.cles) for (const q of W.sites) if (cleUtile(this.me, S.sorte(q)) && connuG(S, q) && S.vis[q.j * n + q.i] && !W.occ[q.j * n + q.i]) { const r = (q.gros ? 3.6 : 2.8) * g, a = X(q.x, q.z), b = Y(q.x, q.z); x.fillStyle = GISE[S.sorte(q)]; x.strokeStyle = '#fff'; x.lineWidth = 0.9 * g; x.beginPath(); x.moveTo(a, b - r); x.lineTo(a + r, b); x.lineTo(a, b + r); x.lineTo(a - r, b); x.closePath(); x.fill(); x.stroke(); }
    for (const q of S.cairns) if (vu(q)) { const r = 5.4 * g; for (const [d, t] of [[1.9 * g, '#10131c'], [1 * g, '#fff'], [-0.6 * g, q.o < 0 ? '#10131c' : vif(q.o)], [-2.6 * g, '#fff']]) { x.fillStyle = t; x.beginPath(); rond(q.x, q.z, r + d); x.fill(); } } // site à tenir : gros point, à la couleur de qui le tient
    const U = S.players.map(() => []); for (const u of S.units.values()) if (uniteVue(S, u)) U[u.o].push(u); const r = 1.75 * g, trace = (L, t, k) => { x.fillStyle = t; x.beginPath(); for (const u of L) rond(u.x, u.z, k); x.fill(); };
    U.forEach((L, o) => { if (o !== H && L.length) { trace(L, '#10131c', r + 0.9 * g); trace(L, vif(o), r); } }); if (H >= 0 && U[H].length) { trace(U[H], '#10131c', r + 1.3 * g); trace(U[H], '#fff', r + 0.7 * g); trace(U[H], vif(H), r); } // les tiens, cerclés de blanc
if (this.but2 && S.t >= this.but2.t && S.t - this.but2.t < 4) { x.strokeStyle = '#57e0c8'; x.lineWidth = 1.5 * g; x.beginPath(); rond(this.but2.x, this.but2.z, (3 + (S.t - this.but2.t) % 1 * 4) * g); x.stroke(); }
    if (this.sigs.length) this.sigMini(x, X, Y, g, Z); // signaux.js
    cadreVue(x, X, Y, Math.pow(e, 0.6), [Z / 2, Z / 2 - 13 * Math.pow(e, 0.6)]);
    if (this.cr) this.cr.dessine(true); // carte des ressources ouverte pendant une partie en ligne
  },
});

{ // gestes d'agrandissement : boutons, deux doigts, molette ; un seul doigt garde son rôle (ui.js)
  const m = $('mini'), D = UI.mdoigts; let deux = false; const ecart = () => { const [a, b] = [...D.values()]; return Math.max(8, Math.hypot(a[0] - b[0], a[1] - b[1])); };
  for (const [i, k] of [['mz+', 2], ['mz-', 0.5]]) { const b = $(i); for (const t of ['pointerdown', 'pointerup', 'pointermove']) b.addEventListener(t, (e) => e.stopPropagation()); b.addEventListener('click', (e) => { e.stopPropagation(); UI.mzoom(k); }); }
  const pose = (e) => { if (e.target.closest('button')) return; if (!D.size) UI.mcentre(); D.set(e.pointerId, [e.clientX, e.clientY]); if (D.size < 2) return; e.stopImmediatePropagation(); m.setPointerCapture(e.pointerId); if (!deux) { deux = true; m.dispatchEvent(new PointerEvent('pointercancel', { pointerId: -1 })); } };
  const bouge = (e) => { if (!D.has(e.pointerId)) return; if (!deux) return void D.set(e.pointerId, [e.clientX, e.clientY]); e.stopImmediatePropagation(); if (D.size !== 2) return; const a = ecart(); D.set(e.pointerId, [e.clientX, e.clientY]); UI.mzoom(ecart() / a); };
  const leve = (e) => { if (e.pointerId === -1 || !D.has(e.pointerId)) return; if (deux) e.stopImmediatePropagation(); else if (e.type === 'pointerup') return void setTimeout(() => D.delete(e.pointerId)); D.delete(e.pointerId); if (!D.size) deux = false; };
  m.addEventListener('pointerdown', pose, true); m.addEventListener('pointermove', bouge, true); for (const t of ['pointerup', 'pointercancel']) m.addEventListener(t, leve, true);
  m.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); UI.mzoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * 0.004)); }, { passive: false });
}

/* ---------- carte des ressources ---------- */
const NATURES = { // couleur du cercle, nom, dessin
  bois: ['#2f9a3a', 'Bois', 'wood'], or: ['#ffcf2e', 'Or', 'gold'], pierre: ['#dfe5ea', 'Pierre', 'stone'], baies: ['#ff4f8a', 'Baies', 'baies'], gibier: ['#d08a4a', 'Gibier', 'gibier'], poisson: ['#35c8ee', 'Poisson', 'poisson'], fer: [GISE.fer, 'Fer', 'fer'], charbon: ['#77787f', 'Charbon', 'charbon'], petrole: [GISE.petrole, 'Pétrole', 'petrole'], uranium: [GISE.uranium, 'Uranium', 'uranium'],
};
const NATURE_DE = { gold: 'or', stone: 'pierre', berry: 'baies', deer: 'gibier', fish: 'poisson' };
const _images = {}; function imageNature(k, fini) { // le dessin de l'interface, utilisable sur une toile
  if (_images[k]) return _images[k]; const s = document.getElementById('i-' + NATURES[k][2]), im = _images[k] = new Image(); im.onload = () => { im.pret = true; fini(); }; im.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24">' + s.innerHTML + '</svg>'); return im;
}
function ressourcesVues(S) { // tout ce que le joueur a découvert et qui reste à prendre
  const W = S.world, n = S.n, R = {}; for (const k in NATURES) R[k] = { L: [], reste: 0, n: 0 }; const vu = (x, z) => S.vis[Math.floor(z) * n + Math.floor(x)];
  for (const r of W.res) { if (!r || r.amt <= 0 || !vu(r.x, r.z)) continue; if (r.kind === 'tree') { R.bois.reste += r.amt; R.bois.n++; } else { const q = R[NATURE_DE[r.kind]]; if (!q) continue; q.L.push({ x: r.x, z: r.z }); q.reste += r.amt; } }
  for (const k in R) R[k].n = R[k].n || groupes(R[k].L, 5).length;
  if (S.cles) { const M = new Map(); for (const b of S.blds.values()) if (BUILDINGS[b.t].cle && batVu(S, b)) M.set(b.x + ',' + b.z, b.o); for (const q of W.sites) if (vu(q.x, q.z) && connuG(S, q) && R[q.cle === 'gold' ? 'or' : q.cle === 'stone' ? 'pierre' : S.sorte(q)]) { const o = M.get(q.x + ',' + q.z); if (q.cle === 'gold' || q.cle === 'stone') { const k = q.cle === 'gold' ? 'or' : 'pierre'; R[k].L.push({ x: q.x, z: q.z, o, gros: q.gros }); R[k].n++; continue; } const k = S.sorte(q); R[k].L.push({ x: q.x, z: q.z, o, gros: q.gros }); R[k].n++; } } return R;
}
function groupes(L, d) { // réunit les points proches : un seul signe par filon
  const G2 = []; for (const p of L) { let c = null; for (const q of G2) if (q.o === p.o && Math.hypot(q.x - p.x, q.z - p.z) < d) { c = q; break; } if (c) { c.x = (c.x * c.k + p.x) / (c.k + 1); c.z = (c.z * c.k + p.z) / (c.k + 1); c.k++; c.M.push(p); c.gros = c.gros || p.gros; } else G2.push({ ...p, k: 1, M: [p] }); }
  for (const c of G2) if (c.k > 1) { let b = null, m = 1e9; for (const p of c.M) { const e = Math.hypot(p.x - c.x, p.z - c.z); if (e < m) { m = e; b = p; } } c.x = b.x; c.z = b.z; } return G2; // le signe se pose sur un vrai filon, jamais à côté
}
Object.assign(UI, {
  carteRes() {
    const S = this.S, n = S.n, moi = this, sans = this.crSans || (this.crSans = new Set()); let R = ressourcesVues(S), signes = null, ech = 0, V = null, fond = null;
    const fin = () => { if (this.mode?.k === 'signal') this.mode = null; this.cr = null; this.fermeChoix(); removeEventListener('resize', taille); this.close(); };
    const b = this.modal('<div class="cr"><div class="crt"><h2>Ressources</h2><button class="btn" data-rep>Repère</button><button class="sq" data-x aria-label="Fermer">' + ic('x') + '</button></div><div class="crc"><canvas aria-label="Carte des ressources découvertes"></canvas><div class="crz"><button class="sq" data-z="1.6" aria-label="Agrandir">+</button><button class="sq" data-z="0.625" aria-label="Réduire">−</button></div></div><div class="crl"></div><p class="sm">Touche la carte pour aller à cet endroit. Seuls les lieux déjà explorés apparaissent.' + (S.pistesOk ? ' En pointillés : les chemins de commerce.' : '') + '</p></div>', fin), c = b.querySelector('canvas'), lg = b.querySelector('.crl');
    const legende = () => { lg.innerHTML = Object.entries(NATURES).filter(([k]) => (S.cles || !GISE[k]) && (k !== 'charbon' || !S.mue(S.human)) && (k !== 'uranium' || (S.petr && this.me.era > 5 && NUCLEAIRE(this.me.f)))).map(([k, [t, nom, d]]) => { const q = R[k], pris = q.L.filter((e) => e.o !== undefined).length, u = GISE[k] ? (q.n > 1 ? ' gisements' : ' gisement') + (pris ? ', ' + pris + (pris > 1 ? ' exploités' : ' exploité') : '') : ''; return '<button data-k="' + k + '" aria-pressed="' + !sans.has(k) + '" style="--t:' + t + '"' + (q.n ? '' : ' class="nul"') + '>' + ic(d) + '<span><b>' + nom + '</b><small>' + (!q.n ? 'pas encore trouvé' : u ? q.n + u : nb(q.reste) + ' à prendre') + '</small></span></button>'; }).join(''); };
    const borne = () => { V.s = clamp(V.s, V.s0, V.s0 * 9); const m = Math.min(n / 2, V.w / 2 / V.s), h = Math.min(n / 2, V.h / 2 / V.s); V.x = clamp(V.x, m, n - m); V.z = clamp(V.z, h, n - h); };
    const place = () => { // un signe par filon, écartés les uns des autres s'ils se couvrent
      const d = V.r * 2, max = V.w * V.h / (d * d * 4); let L; for (const f of [0.95, 1.7, 2.6, 3.8, 5.5]) { L = []; for (const k in NATURES) if (!sans.has(k)) for (const q of groupes(R[k].L, d * (GISE[k] ? 0.95 : f) / V.s)) L.push({ ...q, nat: k, a: q.x * V.s, b: q.z * V.s }); if (L.length <= max) break; } /* vue de loin, on réunit davantage */ for (let t = 0; t < 30; t++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i], q = L[j]; let e = q.a - p.a, f = q.b - p.b; if (Math.abs(e) > d || Math.abs(f) > d) continue; let m = Math.hypot(e, f); if (m >= d) continue; if (m < 0.01) { e = 1; f = 0.3 * (i % 3 - 1); m = 1; } const o = (d - m) / 2 / m * 0.9; p.a -= e * o; p.b -= f * o; q.a += e * o; q.b += f * o; }
      signes = L; ech = V.s;
    };
    const dessine = (neuf) => {
      if (!V) return; if (neuf) { R = ressourcesVues(S); signes = null; legende(); fond = null; } if (!fond) fond = this.crf = fondCarte(S, this.crf, FOND_RES, !sans.has('bois')); borne(); if (!signes || ech !== V.s) place();
      const [x, w, h] = toileCarte(c), X = (a) => w / 2 + (a - V.x) * V.s, Y = (a) => h / 2 + (a - V.z) * V.s; x.fillStyle = 'rgb(' + FOND_RES.nuit + ')'; x.fillRect(0, 0, w, h); x.imageSmoothingEnabled = false; x.drawImage(fond.b, X(0), Y(0), n * V.s, n * V.s);
      for (const q of S.blds.values()) if (batVu(S, q) && !BUILDINGS[q.t].wall) { const t = Math.max(3, q.s * V.s); x.fillStyle = '#10131c'; x.fillRect(X(q.x) - t / 2 - 1, Y(q.z) - t / 2 - 1, t + 2, t + 2); x.fillStyle = vif(q.o); x.fillRect(X(q.x) - t / 2, Y(q.z) - t / 2, t, t); }
      if (this.pistesCarte) this.pistesCarte(x, X, Y, 1.3); // chemins de commerce (commerce_pistes_vues.js)
      for (const q of signes) { const a = w / 2 + q.a - V.x * V.s, e = h / 2 + q.b - V.z * V.s, r = V.r * (q.gros ? 1.15 : 1); if (a < -r || e < -r || a > w + r || e > h + r) continue; const p = (t, k) => { x.fillStyle = t; x.beginPath(); x.arc(a, e, k, 0, 7); x.fill(); }; if (q.o !== undefined) { p('#fff', r + 3); p(vif(q.o), r + 2); } p('#10131c', r); p(NATURES[q.nat][0], r - 1); p('#2b2230', r - 3); const im = imageNature(q.nat, () => { if (moi.cr) dessine(); }), t = (r - 3) * 1.62; if (im.pret) x.drawImage(im, a - t / 2, e - t / 2, t, t); }
      moi.sigCarte(x, X, Y, V.s); cadreVue(x, X, (a, b) => Y(b), 1.2); // repères : signaux.js
    };
    const taille = () => { const w = c.clientWidth, h = c.clientHeight, s0 = Math.min(w, h) / n, z = V ? V.s / V.s0 : 1; V = { x: V ? V.x : n / 2, z: V ? V.z : n / 2, w, h, s0, s: s0 * z, r: clamp(Math.min(w, h) / 38, 9.5, 15) }; signes = null; dessine(); };
    const zoome = (k, px = V.w / 2, py = V.h / 2) => { const a = V.x + (px - V.w / 2) / V.s, e = V.z + (py - V.h / 2) / V.s; V.s = clamp(V.s * k, V.s0, V.s0 * 9); V.x = a - (px - V.w / 2) / V.s; V.z = e - (py - V.h / 2) / V.s; dessine(); };
    /* gestes : glisser, pincer, molette, toucher */
    const D = new Map(); let bouge = 0; const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); if (!D.size) bouge = 0; D.set(e.pointerId, pos(e)); });
    c.addEventListener('pointermove', (e) => { const a = D.get(e.pointerId); if (!a) return; const p = pos(e); if (D.size === 1) { if (!bouge && Math.hypot(p[0] - a[0], p[1] - a[1]) < 7) return; bouge = 1; V.x -= (p[0] - a[0]) / V.s; V.z -= (p[1] - a[1]) / V.s; D.set(e.pointerId, p); dessine(); } else { bouge = 1; const q = [...D].find(([i]) => i !== e.pointerId)[1], k = Math.hypot(p[0] - q[0], p[1] - q[1]) / Math.max(1, Math.hypot(a[0] - q[0], a[1] - q[1])); D.set(e.pointerId, p); zoome(k, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } });
    c.addEventListener('pointercancel', (e) => D.delete(e.pointerId)); c.addEventListener('pointerup', (e) => { if (!D.delete(e.pointerId) || bouge || D.size) return; const p = pos(e), x = V.x + (p[0] - V.w / 2) / V.s, z = V.z + (p[1] - V.h / 2) / V.s; if (x < 0 || z < 0 || x > n || z > n) return; if (moi.carteTouche(x, z, 17 / V.s)) return dessine(); fin(); G.look(x, z); });
    c.addEventListener('wheel', (e) => { e.preventDefault(); zoome(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * 0.003), ...pos(e)); }, { passive: false });
    b.onclick = (e) => { const t = e.target.closest('button'); if (!t) return; if ('x' in t.dataset) return fin(); if ('rep' in t.dataset) return moi.choixSignal(); if (t.dataset.z) return zoome(+t.dataset.z); const k = t.dataset.k; if (sans.has(k)) sans.delete(k); else sans.add(k); if (k === 'bois') fond = null; signes = null; legende(); dessine(); };
    this.cr = { dessine, fin, get signes() { return signes; }, get V() { return V; } }; addEventListener('resize', taille); legende(); taille();
  },
});
