/* European Empire — métiers : le bandeau du bas montre l'insigne de ce que fait chaque villageois. */
'use strict';
const METIERS = {
  bois: { n: ['Bûcheron'], c: '#6f8f4a' }, or: { n: ['Orpailleur', 'Mineur', 'Mineur', 'Mineur', 'Mineur', 'Mineur', 'Mineur', 'Mineur'], c: '#c9962b' }, pierre: { n: ['Carrier'], c: '#8d949b' },
  chasse: { n: ['Chasseur'], c: '#a5653a' }, baies: { n: ['Cueilleur'], c: '#b5466a' }, ferme: { n: ['Cultivateur', 'Cultivateur', 'Laboureur', 'Laboureur', 'Laboureur', 'Fermier', 'Fermier', 'Agriculteur'], c: '#c4a23a' },
  chantier: { n: ['Bâtisseur', 'Bâtisseur', 'Charpentier', 'Maçon', 'Maçon', 'Maçon', 'Ouvrier', 'Ouvrier'], c: '#c0703c' }, porte: { n: ['Porteur'], c: '#8a6a4c' }, milice: { n: ['Milicien'], c: '#a5301e' }, peche: { n: ['Pêcheur'], c: '#2f7f9a' }, negoce: { n: ['Marchand'], c: '#b8862e' }, passeur: { n: ['Passeur', 'Passeur', 'Passeur', 'Passeur', 'Passeur', 'Passeur', 'Transport', 'Transport'], c: '#5a6f9a' }, marche: { n: ['En route'], c: '#4c7f8c' }, repos: { n: ['Sans travail'], c: '#77616a' },
};
const M_CLES = Object.keys(METIERS);
function metier(S, u) { // clé du métier d'après l'ordre en cours
  const o = u.ord; if (estNavire(u)) return u.t === 'navpetrole' ? (o.k === 'prospecte' ? 'sonde' : o.k === 'monte' ? 'chantier' : o.k === 'move' ? 'marche' : 'repos') : u.t === 'pecheur' ? (o.k === 'gather' ? 'peche' : o.k === 'move' ? 'marche' : 'repos') : u.t === 'marchand' ? (o.k === 'negoce' ? 'negoce' : o.k === 'move' ? 'marche' : 'repos') : u.cg && u.cg.length ? 'passeur' : o.k === 'idle' ? 'passeur' : 'marche'; if (o.k === 'gather') { const r = S.world.res[o.id], k = r ? r.kind : o.kind; return { tree: 'bois', gold: 'or', stone: 'pierre', deer: 'chasse', berry: 'baies' }[k] || 'porte'; }
  return { prospecte: 'sonde', garnir: 'marche', farm: 'ferme', build: 'chantier', repair: 'chantier', drop: 'porte', atk: 'milice', amove: 'milice', move: 'marche' }[o.k] || 'repos';
}
const metierNom = (k, era) => { const n = METIERS[k].n; return n[era] || n[0]; };
/* insignes dessinés, sans lettres : cognée, pic, bloc, arc, panier, épi, maillet, hotte, épée, flèche, attente */
function insigne(x, k) {
  x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 5; const L = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
  if (k === 'bois') { L(20, 47, 40, 19); x.beginPath(); x.moveTo(31, 17); x.quadraticCurveTo(27, 30, 18, 27); x.quadraticCurveTo(20, 14, 36, 13); x.closePath(); x.fill(); }
  else if (k === 'or') { L(20, 47, 40, 21); x.beginPath(); x.moveTo(22, 17); x.quadraticCurveTo(40, 12, 48, 34); x.stroke(); }
  else if (k === 'pierre') { x.beginPath(); x.moveTo(16, 44); x.lineTo(20, 27); x.lineTo(33, 19); x.lineTo(46, 28); x.lineTo(48, 44); x.closePath(); x.fill(); x.strokeStyle = METIERS[k].c; x.lineWidth = 3; L(20, 28, 34, 32, 46, 28); L(34, 32, 34, 43); }
  else if (k === 'chasse') { x.beginPath(); x.arc(24, 32, 17, -1.25, 1.25); x.stroke(); x.lineWidth = 2.5; L(29, 16, 29, 48); x.lineWidth = 4; L(16, 32, 50, 32); L(44, 26, 50, 32, 44, 38); }
  else if (k === 'baies') { x.beginPath(); x.moveTo(16, 31); x.lineTo(48, 31); x.lineTo(43, 47); x.lineTo(21, 47); x.closePath(); x.fill(); x.lineWidth = 4; x.beginPath(); x.arc(32, 31, 13, Math.PI, 0); x.stroke(); }
  else if (k === 'ferme') { L(32, 49, 32, 20); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { x.beginPath(); x.ellipse(32 + s * 7, 38 - i * 9, 3.6, 6.5, s * 0.7, 0, 7); x.fill(); } x.beginPath(); x.ellipse(32, 15, 3.6, 6.5, 0, 0, 7); x.fill(); }
  else if (k === 'chantier') { L(22, 48, 36, 26); x.save(); x.translate(37, 22); x.rotate(-0.98 + Math.PI / 2); x.fillRect(-13, -6.5, 26, 13); x.restore(); }
  else if (k === 'porte') { x.fillRect(18, 28, 28, 19); L(18, 22, 46, 22); }
  else if (k === 'milice') { L(20, 46, 45, 17); L(19, 34, 32, 46); }
  else if (k === 'peche') { x.beginPath(); x.ellipse(29, 32, 15, 9, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(40, 32); x.lineTo(52, 22); x.lineTo(52, 42); x.closePath(); x.fill(); x.fillStyle = METIERS[k].c; x.beginPath(); x.arc(21, 30, 2.6, 0, 7); x.fill(); }
  else if (k === 'negoce') { x.beginPath(); x.arc(32, 32, 15, 0, 7); x.stroke(); x.beginPath(); x.arc(32, 32, 7, 0, 7); x.fill(); }
  else if (k === 'passeur') { x.beginPath(); x.moveTo(14, 38); x.lineTo(50, 38); x.quadraticCurveTo(46, 50, 38, 50); x.lineTo(25, 50); x.quadraticCurveTo(17, 48, 14, 38); x.fill(); L(31, 37, 31, 14); x.beginPath(); x.moveTo(34, 16); x.lineTo(47, 33); x.lineTo(34, 33); x.closePath(); x.fill(); }
  else if (k === 'marche') { L(17, 32, 45, 32); L(35, 21, 46, 32, 35, 43); }
  else { for (const a of [20, 32, 44]) { x.beginPath(); x.arc(a, 32, 4, 0, 7); x.fill(); } }
}
const _im = {}; function icMetier(k) { // pastille du métier, pour le bandeau du bas
  if (!_im[k]) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fillStyle = METIERS[k].c; x.fill(); insigne(x, k); _im[k] = c.toDataURL(); } return _im[k];
}
