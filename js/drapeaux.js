/* European Empire — quand un dirigeant parle : drapeau de son pays et monument placé derrière lui, tous deux accordés à l'époque.
   Avant les drapeaux nationaux, la bannière reprend l'emblème du moment (js/blasons.js). Les images films/m_*.webp sont des
   monuments modelés pour le jeu (outils/monuments). */
'use strict';
const MONUMENTS = { // époque où il apparaît : [image, légende]
  france: { 0: ['carnac', 'les alignements de Carnac'], 3: ['notredame', 'Notre-Dame de Paris'], 4: ['chambord', 'le château de Chambord'], 5: ['arctriomphe', 'l’Arc de Triomphe'], 6: ['eiffel', 'la tour Eiffel'], 7: ['arctriomphe', 'l’Arc de Triomphe'] },
  angleterre: { 0: ['stonehenge', 'Stonehenge'], 3: ['tourlondres', 'la tour de Londres'], 5: ['bigben', 'Big Ben'] },
  italie: { 0: ['nuraghe', 'un nuraghe de Sardaigne'], 2: ['colisee', 'le Colisée'], 3: ['pise', 'la tour de Pise'], 4: ['duomo', 'la cathédrale de Florence'], 5: ['vittoriano', 'le Vittoriano, à Rome'], 7: ['colisee', 'le Colisée'] },
  allemagne: { 0: ['externsteine', 'les rochers des Externsteine'], 3: ['spire', 'la cathédrale de Spire'], 4: ['holstentor', 'la Holstentor de Lübeck'], 5: ['brandebourg', 'la porte de Brandebourg'], 7: ['cologne', 'la cathédrale de Cologne'] },
  espagne: { 0: ['menga', 'le dolmen de Menga'], 2: ['aqueduc', 'l’aqueduc de Ségovie'], 3: ['alcazar', 'l’alcazar de Ségovie'], 4: ['giralda', 'la Giralda de Séville'], 5: ['alcala', 'la porte d’Alcalá, à Madrid'], 7: ['sagrada', 'la Sagrada Família'] },
  grece: { 0: ['mycenes', 'la porte des Lionnes de Mycènes'], 2: ['parthenon', 'le Parthénon'], 3: ['sophie', 'Sainte-Sophie de Constantinople'], 5: ['parthenonr', 'le Parthénon'] },
  autriche: { 0: ['mondsee', 'les maisons sur pilotis de Mondsee'], 2: ['heidentor', 'la Heidentor de Carnuntum'], 3: ['stephansdom', 'la cathédrale Saint-Étienne de Vienne'], 5: ['schonbrunn', 'le château de Schönbrunn'], 7: ['stephansdom', 'la cathédrale Saint-Étienne de Vienne'] },
  russie: { 0: ['kostenki', 'les huttes en os de mammouth de Kostienki'], 2: ['diakovo', 'le village fortifié de Diakovo'], 3: ['novgorod', 'Sainte-Sophie de Novgorod'], 4: ['basile', 'Saint-Basile, à Moscou'], 5: ['hiver', 'le palais d’Hiver'], 7: ['spasskaia', 'le Kremlin de Moscou'] },
};
const paysEtNom = (p) => { const n = FACTIONS[p.f].name, s = stateName(p); return s === n ? n : n + ' (' + s + ')'; }; // le pays d'abord, puis son nom du moment
const monumentDe = (p) => { const M = MONUMENTS[p.f]; let w = null; if (M) for (const e in M) if (+e <= p.era) w = M[e]; return w; };
const drapeau = (() => {
  const R = (c, x = 0, y = 0, w = 54, h = 36) => '<path fill="' + c + '" d="M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + -w + 'z"/>', T = (d, c, l) => '<path fill="none" stroke="' + c + '" stroke-width="' + l + '" d="' + d + '"/>';
  const V = (a, b, c) => R(a, 0, 0, 18) + R(b, 18, 0, 18) + R(c, 36, 0, 18), H = (a, b, c) => R(a, 0, 0, 54, 12) + R(b, 0, 12, 54, 12) + R(c, 0, 24, 54, 12), croix = (f, c, l) => R(f) + R(c, 27 - l / 2, 0, l, 36) + R(c, 0, 18 - l / 2, 54, l);
  const ecuss = (f, e, x, y, w, h) => '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" viewBox="0 0 32 36" preserveAspectRatio="none">' + EMBLEMES[f][e][1]() + '</svg>', etire = (f, e) => ecuss(f, e, 0, 0, 54, 36);
  const banniere = (f, e) => { const d = EMBLEMES[f][e][1](), c = (/fill="(#[0-9a-f]+)"/i.exec(d) || [0, '#7a2430'])[1]; return R(c) + '<svg x="11" y="0" width="32" height="36" viewBox="0 0 32 36">' + d + '</svg>'; };
  const union = () => R('#1f3a7a') + T('M0 0 54 36M54 0 0 36', '#fff', 7.200) + T('M0 0 54 36M54 0 0 36', '#c8202f', 2.600) + T('M27 0v36M0 18h54', '#fff', 12) + T('M27 0v36M0 18h54', '#c8202f', 7.200);
  const fr = () => V('#21468b', '#fff', '#cf2436'), it = () => V('#2f8a4a', '#fff', '#c8303a'), savoie = () => it() + '<path fill="#24509f" d="M20.500 10h13v10c0 4-3.500 6-6.500 7.200-3-1.200-6.500-3.200-6.500-7.200z"/><path fill="#c8202f" d="M21.500 11h11v9c0 3.400-3 5-5.500 6-2.500-1-5.500-2.600-5.500-6z"/><path stroke="#fff" stroke-width="2.400" d="M27 11v15M21.500 17.500h11"/>';
  const nrj = () => H('#1c1a19', '#c8202f', '#eebb2b'), rbr = () => H('#c8202f', '#fff', '#c8202f'), bbr = () => H('#fff', '#2347a0', '#c8303a'), esp = () => R('#ad1f25') + R('#f0bd22', 0, 9, 54, 18) + ecuss('espagne', 3, 13, 11.500, 11, 13);
  const D = {
    france: { 5: fr, 6: fr, 7: fr }, angleterre: { 4: () => croix('#fff', '#c8202f', 7.200), 5: union, 6: union, 7: union }, italie: { 3: () => etire('italie', 3), 5: savoie, 6: savoie, 7: it },
    allemagne: { 5: () => H('#1c1a19', '#fff', '#c8202f'), 6: nrj, 7: nrj }, espagne: { 3: () => etire('espagne', 3), 4: () => etire('espagne', 4), 5: esp, 6: () => H('#c8202f', '#f0bd22', '#653a7c'), 7: esp },
    grece: { 4: () => etire('grece', 4), 5: () => croix('#2a63a8', '#fff', 7.200), 6: () => croix('#2a63a8', '#fff', 7.200), 7: () => { let s = R('#fff'); for (let i = 0; i < 9; i += 2) s += R('#2a63a8', 0, i * 4, 54, 4); return s + R('#2a63a8', 0, 0, 20, 20) + R('#fff', 8, 0, 4, 20) + R('#fff', 0, 8, 20, 4); } },
    autriche: { 3: rbr, 4: rbr, 5: () => R('#1c1a19', 0, 0, 54, 18) + R('#eebb2b', 0, 18, 54, 18), 6: () => R('#c8202f', 0, 0, 54, 12) + R('#fff', 0, 12, 54, 12) + R('#c8202f', 0, 24, 27, 12) + R('#2f7d46', 27, 24, 27, 12) + R('#d9a321', 8, 10, 13, 16) + R('#d9a321', 33, 10, 13, 16) + ecuss('autriche', 3, 9, 11, 11, 14) + '<svg x="34" y="11" width="11" height="14" viewBox="0 0 32 36" preserveAspectRatio="none">' + [0, 1, 2, 3].map((i) => R(i % 2 ? '#fff' : '#c8202f', 0, i * 9, 32, 9)).join('') + '</svg>', 7: rbr },
    russie: { 5: bbr, 6: bbr, 7: () => R('#c3202c') + ecuss('russie', 7, 3, 1, 18, 21) },
  }, G = {};
  return (p) => { const k = p.f + p.era, d = D[p.f] && D[p.f][p.era]; return G[k] || (G[k] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 54 36" width="216" height="144">' + (d ? d() : banniere(p.f, p.era)) + '</svg>')); };
})();
