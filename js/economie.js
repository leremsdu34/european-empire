/* European Empire — victoire par l'économie : à la fin du temps, le peuple à la plus grosse économie gagne.
   Comptent, à leur coût : réserves, villageois et bateaux civils, bâtiments, découvertes et époques franchies. L'armée ne compte pas. */
'use strict';
const coutTotal = (c) => { let s = 0; for (const k in c) s += c[k]; return s; };
const civil = (t) => UNITS[t].cls === 'work' || (UNITS[t].cls === 'nav' && !UNITS[t].atk);
const V_CIVIL = 37; // la force militaire vue par la diplomatie ne compte plus les abatteuses
const metierCivil = (t) => UNITS[t].cls === 'work' || (UNITS[t].cls === 'nav' && !UNITS[t].atk && !UNITS[t].nb && !UNITS[t].places); // villageois, abatteuse, pêche, commerce, pétrolier : jamais comptés dans l'armée
function economies(S) { // une valeur par joueur, zéro pour un peuple vaincu
  const v = S.players.map((p) => { let s = p.food + p.wood + p.gold + p.stone; if (S.cles) for (const k of CLES) s += p[k]; for (let e = (S.o.era || 0) + 1; e <= p.era; e++) s += coutTotal(ERAS[e].cost) + (S.cles && PASSAGE[e] ? coutTotal(PASSAGE[e]) : 0); for (const k in p.tech) if (p.tech[k] === 2) s += coutTotal(TECHS[k].cost); return s; });
  for (const u of S.units.values()) { if (civil(u.t)) v[u.o] += coutTotal(UNITS[u.t].cost); for (const c of u.cg || []) if (civil(c.t)) v[u.o] += coutTotal(UNITS[c.t].cost); }
  for (const b of S.blds.values()) { v[b.o] += coutTotal(BUILDINGS[b.t].cost) * Math.min(1, b.p); if (b.gar) v[b.o] += b.gar.length * coutTotal(UNITS.colon.cost); for (const q of b.q || []) if (q.k !== 'u' || civil(q.id)) v[b.o] += coutTotal(q.k === 'mod' ? q.c : (q.k === 'era' ? ERAS : q.k === 'tech' ? TECHS : UNITS)[q.id].cost); }
  return v.map((s, i) => (S.players[i].alive ? Math.round(s) : 0));
}
const ecoFin = (S) => Math.max(regle(S.o, 'duree') * 60, S.o.ecoMin || 0), ecoReste = (S) => (vicOn(S.o, 'economie') ? ecoFin(S) - S.t : Infinity);
const ecoOrdre = (S, v = economies(S)) => S.players.map((p) => p.i).sort((a, b) => v[b] - v[a] || a - b);
/* règle ajoutée ou raccourcie en cours de partie : cinq minutes au moins pour réagir */
function ecoRegle(S) { S.o.ecoMin = 0; if (ecoReste(S) < 300) S.o.ecoMin = Math.ceil(S.t) + 300; }
function ecoTick(S) { // une fois par seconde
  if (S.over !== null || !vicOn(S.o, 'economie')) return; const r = Math.round(ecoReste(S)); if (r > 0 && r !== 300 && r !== 60) return;
  const w = ecoOrdre(S)[0]; if (r > 0) { S.ev.push({ k: 'eco', o: w, mn: r / 60 }); return; }
  const h = S.hum[0]; if (!S.o.hum && w !== h && h >= 0 && regle(S.o, 'allies') && S.rel[h][w] === 2) S.end(h, 'ecoallie'); else S.end(w, 'economie'); // en ligne, chaque écran dit si le vainqueur est un allié
}
