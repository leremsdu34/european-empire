/* European Empire — bases militaires et ports séparés (parties v >= V_GARNISON ; les plus anciennes gardent leurs règles).
   Port civil (port) : pêche et commerce. Port militaire (portmil) : transports de troupes et navires de guerre, dès l'âge du bronze.
   À l'époque contemporaine, la base militaire (armes) et la base mobile déployée (campement) forment aussi des blindés.
   À charger après campagne et energie, avant ai. */
'use strict';
Object.assign(BUILDINGS, {
  portmil: { name: 'Port militaire', size: 4, era: 1, v: V_GARNISON, cost: { wood: 150, stone: 40 }, time: 34, hp: 1700, los: 9, h: 3.3, mil: true, desc: 'À bâtir sur une rive. Forme les transports de troupes et les navires de guerre.' },
});
COURANT.portmil = 1; ACQUIS_MER.push('portmil');
BNAME.portmil = ['Port de guerre', 'Mouillage de guerre', 'Port de guerre', 'Port de guerre', 'Arsenal', 'Arsenal', 'Base navale', 'Base navale'];
{
  const MIL = {
    france: { 2: 'Port de guerre vénète', 3: 'Clos aux galées', 4: 'Arsenal des galères', 5: 'Arsenal de marine', 6: 'Port militaire', 7: 'Base navale' },
    angleterre: { 2: 'Port de guerre breton', 3: 'Port royal', 4: 'Dock royal', 5: 'Royal Dockyard', 6: 'Base de la Royal Navy', 7: 'Base navale' },
    italie: { 2: 'Navalia', 3: 'Darsena', 4: 'Arsenale', 5: 'Arsenal royal', 6: 'Arsenal militaire', 7: 'Base navale' },
    allemagne: { 2: 'Lände de guerre', 3: 'Port des cogues de guerre', 5: 'Arsenal de la marine', 6: 'Kaiserliche Werft', 7: 'Marinestützpunkt' },
    espagne: { 2: 'Port de guerre ibère', 3: 'Atarazanas', 4: 'Atarazanas royales', 5: 'Real Arsenal', 6: 'Base naval', 7: 'Base naval' },
    grece: { 1: 'Hangars mycéniens', 2: 'Hangars à trières', 3: 'Néorion', 4: 'Hangars à galères', 5: 'Arsenal de Poros', 6: 'Arsenal de Salamine', 7: 'Base navale de Salamine' },
    autriche: { 2: 'Port de la flottille du Danube', 3: 'Lände de guerre', 4: 'Arsenal du Danube', 5: 'Arsenal de Trieste', 6: 'Arsenal de Pola', 7: 'Base fluviale' },
    russie: { 2: 'Mouillage de guerre', 3: 'Pristan de guerre', 4: 'Chantier de guerre', 5: 'Chantier de l’Amirauté', 6: 'Base de Cronstadt', 7: 'Base navale' },
  };
  const CIVIL = { // les noms militaires du port partagé passent au port militaire
    france: { 3: 'Port de pêche et de commerce', 5: 'Port de commerce' }, angleterre: { 4: 'Quais marchands', 5: 'Docks marchands' }, italie: { 3: 'Porto', 4: 'Port marchand', 5: 'Porto mercantile' }, allemagne: { 6: 'Port de commerce' },
    espagne: { 3: 'Port de commerce', 5: 'Puerto' }, grece: { 2: 'Emporion', 3: 'Port byzantin', 5: 'Port d’Hermoupolis' }, autriche: { 5: 'Port franc de Trieste', 6: 'Port de Trieste' }, russie: { 5: 'Port marchand', 6: 'Port de commerce' },
  };
  const noms = {}; for (const f in BNPEUPLE) { BNPEUPLE[f].portmil = MIL[f]; const a = BNPEUPLE[f].port; noms[f] = [a, { ...a, ...CIVIL[f] }]; }
  const B0 = BNAME.port, B1 = B0.map((n, e) => (e === 5 ? 'Port' : n)), A0 = BNAME.armes, A1 = A0.map((n, e) => (e > 6 ? 'Base militaire' : n)), GUERRE = ['transport', 'galere', 'vaisseau', 'sousmarin', 'porteavions'], SAVOIRS = ['ev_radarmer', 'ev_coque', 'ev_propulsion'];
  const D = BUILDINGS, d0 = [D.port.desc, D.armes.desc, D.campement.desc, UNITS.basemobile.desc];
  SUR_REGIME.push((neuf, a) => {
    const k = a > 4 ? 1 : 0, ou = k ? 'portmil' : 'port'; for (const t of GUERRE) UNITS[t].from = ou; for (const t of SAVOIRS) TECHS[t].at = ou;
    for (const f in noms) BNPEUPLE[f].port = noms[f][k]; BNAME.port = k ? B1 : B0; BNAME.armes = k ? A1 : A0;
    D.port.desc = k ? 'À bâtir sur une rive. Forme les bateaux de pêche et de commerce. Les navires de guerre viennent du port militaire.' : d0[0];
    D.armes.desc = k ? d0[1] + ' À l’époque contemporaine, elle forme aussi des blindés.' : d0[1]; D.campement.desc = k ? 'Forme des soldats et des blindés sur place.' : d0[2]; UNITS.basemobile.desc = k ? 'Base militaire sur roues. Déploie-la où tu veux : elle devient un camp qui forme des soldats et des blindés, voit loin et se défend. Replie-la pour avancer avec l’armée.' : d0[3];
    const BL = ['cavalier', 'cuirassier', 'blinde']; if (k) { D.armes.blindes = BL; D.campement.blindes = ['garde', ...BL]; } else { delete D.armes.blindes; delete D.campement.blindes; }
  });
}
