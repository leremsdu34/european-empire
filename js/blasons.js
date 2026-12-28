/* European Empire — écus des peuples : armes historiques simplifiées, dessinées pour le jeu, lisibles à trente pixels. */
'use strict';
const _LYS = 'M5 0C6.600 2.200 6.900 4 6 6.200 7 5 8.600 4.600 9.600 5.600c.9 1-.1 2.700-1.600 2.400-.9-.2-1.600.2-1.900 1H7v1.200H5.900L6.600 12H3.400l.7-1.800H3V9h.9C3.600 8.200 2.900 7.800 2 8 .5 8.300-.5 6.600.4 5.600c1-1 2.600-.6 3.600.6C3.100 4 3.400 2.200 5 0z';
const _pan = (c, x, y, w, h) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>';
const _lauriers = () => { let s = '<path d="M16 27C8 25 6 15 11 8M16 27c8-2 10-12 5-19" fill="none" stroke="#e8bd4a" stroke-width="1.300"/>'; for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const a = 1.35 - i * 0.44, x = 16 + k * Math.cos(a) * 8.2, y = 17.5 + Math.sin(a) * 9.4; for (const e of [-1, 1]) s += '<ellipse cx="' + (x + k * e * 1.7).toFixed(1) + '" cy="' + (y - 1.2).toFixed(1) + '" rx="1.300" ry="2.700" fill="#f0c653" transform="rotate(' + Math.round(k * (e * 34 - i * 13 + 32)) + ' ' + (x + k * e * 1.7).toFixed(1) + ' ' + (y - 1.2).toFixed(1) + ')"/>'; } return s; };
const _aigle = (c) => '<g fill="none" stroke="' + c + '" stroke-linecap="round" stroke-width="2.300"><path d="M14 13C10 12 8 9 7.500 6M14 15C9 15 6 12.500 5 9.500M14 17.500c-4 1-7 0-8.500-2.500M14 20c-2.500 1.500-5 1.500-7 .5M18 13c4-1 6-4 6.500-7M18 15c5 0 8-2.500 9-5.500M18 17.500c4 1 7 0 8.500-2.500M18 20c2.500 1.500 5 1.500 7 .5"/><path d="M16 23v6M15 23l-3 5M17 23l3 5" stroke-width="2"/></g><ellipse cx="16" cy="17" rx="3.400" ry="7" fill="' + c + '"/><circle cx="15.500" cy="8" r="2.700" fill="' + c + '"/><path d="M13.500 7 10 8.600l3.500 1z" fill="#b3202a"/>';
const ECUS = {
  france: _pan('#24509f', 0, 0, 32, 36) + [[5.500, 5], [16.500, 5], [11, 17]].map(([x, y]) => '<path transform="translate(' + x + ' ' + y + ')" fill="#f4c94f" d="' + _LYS + '"/>').join(''), // France moderne
  angleterre: _pan('#f5f1e6', 0, 0, 32, 36) + _pan('#c3202c', 13, 0, 6, 36) + _pan('#c3202c', 0, 12, 32, 6), // croix de saint Georges
  italie: _pan('#8c1d22', 0, 0, 32, 36) + _lauriers(), // couronne de laurier romaine
  allemagne: _pan('#e9bb3c', 0, 0, 32, 36) + _aigle('#1c1916'), // aigle du Saint-Empire
  espagne: _pan('#b3202a', 0, 0, 32, 36) + '<path fill="#f0c653" d="M7 28V13h1.500v2h2v-2H12v5h1V8h1.500v2h3V8H19v10h1v-5h1.500v2h2v-2H25v15z"/><path fill="#24509f" d="M14 28v-5a2 2 0 0 1 4 0v5zM9 18.500h1.800v3H9zM21.200 18.500H23v3h-1.800zM15 12.500h2v3h-2z"/>', // château de Castille
  grece: _pan('#a81f2b', 0, 0, 32, 36) + _pan('#f0c653', 14, 0, 4, 36) + _pan('#f0c653', 0, 14, 32, 4) + [[5, 5, 1], [27, 5, -1], [7, 21, 1], [25, 21, -1]].map(([x, y, k]) => '<path transform="translate(' + x + ' ' + y + ') scale(' + k + ' 1)" fill="none" stroke="#f0c653" stroke-width="1.700" d="M0 0v7M0 0h2.500a1.700 1.700 0 0 1 0 3.500H0h3a1.800 1.800 0 0 1 0 3.500H0"/>').join(''), // croix aux quatre bêtas des Paléologues
  autriche: _pan('#c3202c', 0, 0, 32, 36) + _pan('#f5f1e6', 0, 11, 32, 9), // fasce d'argent
  russie: _pan('#f5f1e6', 0, 0, 32, 12) + _pan('#2a55a8', 0, 11, 32, 10) + _pan('#c3202c', 0, 21, 32, 15), // tricolore de Pierre le Grand
  suede: _pan('#2a63a8', 0, 0, 32, 36) + _pan('#f0c653', 10, 0, 5, 36) + _pan('#f0c653', 0, 12, 32, 5), pologne: _pan('#f5f1e6', 0, 0, 32, 17) + _pan('#c3202c', 0, 17, 32, 19),
};
const hexa = (h) => '#' + h.toString(16).padStart(6, '0');
const _ecu = {}; function ecu(f, bord = 0xf4e9d2) { // image de l'écu, cernée à la couleur du joueur
  const k = f + bord; return _ecu[k] || (_ecu[k] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 36 40"><defs><clipPath id="e"><path d="M1 1h30v17c0 9-7 14-15 17C8 32 1 27 1 18z"/></clipPath></defs><g clip-path="url(#e)">' + ECUS[f] + '</g><path d="M1 1h30v17c0 9-7 14-15 17C8 32 1 27 1 18z" fill="none" stroke="#1a0c15" stroke-width="5"/><path d="M1 1h30v17c0 9-7 14-15 17C8 32 1 27 1 18z" fill="none" stroke="' + hexa(bord) + '" stroke-width="3"/></svg>'));
}
