/* European Empire — diplomatie : dirigeants, opinions, traités, dialogues. */
'use strict';
const REL = ['En guerre', 'En paix', 'Alliés'];
const TREATY = 300; // durée d'un traité de paix, en secondes
/* Dirigeants réels, par lignée et par époque (la clé est l'époque où ils apparaissent). Les répliques sont inventées pour le jeu.
   Pierre et bronze : aucun nom n'est connu, le chef reste donc anonyme. Seules des personnes mortes depuis plus de cinquante ans sont représentées ;
   à défaut, l'époque contemporaine a un dirigeant inventé. */
const LEADERS = {
  france: { agress: 0.6, greed: 0.45, loyal: 0.65, v: 'fier', who: { 0: ['Chef de clan', 'Nom perdu', 'clan'], 2: ['Vercingétorix', 'Chef des Arvernes', 'vercin'], 3: ['Charlemagne', 'Roi des Francs', 'charlem'], 4: ['François Iᵉʳ', 'Roi de France', 'francois'], 5: ['Napoléon Iᵉʳ', 'Empereur des Français', 'napoleon'], 6: ['Georges Clemenceau', 'Président du Conseil', 'clemenceau'], 7: ['Charles de Gaulle', 'Président de la République', 'degaulle'] } },
  angleterre: { agress: 0.45, greed: 0.65, loyal: 0.75, v: 'flegme', who: { 0: ['Chef de clan', 'Nom perdu', 'clan'], 2: ['Boadicée', 'Reine des Icènes', 'boadicee'], 3: ['Guillaume le Conquérant', 'Roi d’Angleterre', 'guillaume'], 4: ['Élisabeth Iʳᵉ', 'Reine d’Angleterre', 'elisabeth'], 5: ['Victoria', 'Reine et impératrice des Indes', 'victoria'], 6: ['Winston Churchill', 'Premier ministre', 'churchill'] } },
  italie: { agress: 0.6, greed: 0.6, loyal: 0.55, v: 'ruse', who: { 0: ['Cheffe de clan', 'Nom perdu', 'clanf'], 2: ['Auguste', 'Empereur romain', 'auguste'], 3: ['Mathilde de Toscane', 'Comtesse de Toscane', 'mathilde'], 4: ['Laurent de Médicis', 'Maître de Florence', 'medicis'], 5: ['Victor-Emmanuel II', 'Roi d’Italie', 'victoremm'], 6: ['Giovanni Giolitti', 'Président du Conseil', 'giolitti'], 7: ['Alcide De Gasperi', 'Président du Conseil', 'gasperi'] } },
  allemagne: { agress: 0.7, greed: 0.4, loyal: 0.7, v: 'fer', who: { 0: ['Chef de clan', 'Nom perdu', 'clan'], 2: ['Arminius', 'Chef des Chérusques', 'arminius'], 3: ['Frédéric Barberousse', 'Empereur du Saint-Empire', 'barberousse'], 4: ['Maximilien Iᵉʳ', 'Empereur du Saint-Empire', 'maximilien'], 5: ['Otto von Bismarck', 'Chancelier de l’Empire allemand', 'bismarck'], 6: ['Gustav Stresemann', 'Ministre des Affaires étrangères', 'stresemann'], 7: ['Konrad Adenauer', 'Chancelier fédéral', 'adenauer'] } },
  espagne: { agress: 0.55, greed: 0.8, loyal: 0.6, v: 'fier', who: { 0: ['Cheffe de clan', 'Nom perdu', 'clanf'], 2: ['Indibil', 'Roi des Ilergètes', 'indibil'], 3: ['Isabelle la Catholique', 'Reine de Castille', 'isabelle'], 4: ['Charles Quint', 'Roi d’Espagne et empereur', 'quint'], 5: ['Isabelle II', 'Reine d’Espagne', 'isabelle2'], 6: ['Manuel Azaña', 'Président de la République', 'azana'], 7: ['Elena Navarro', 'Présidente du gouvernement, personnage inventé', 'inv_f'] } },
  grece: { agress: 0.35, greed: 0.5, loyal: 0.85, v: 'sage', who: { 0: ['Chef de clan', 'Nom perdu', 'clan'], 2: ['Alexandre le Grand', 'Roi de Macédoine', 'alexandre'], 3: ['Justinien Iᵉʳ', 'Empereur byzantin', 'justinien'], 4: ['Constantin Paléologue', 'Despote de Morée', 'constantin'], 5: ['Ioánnis Kapodístrias', 'Premier gouverneur de Grèce', 'kapodistrias'], 6: ['Elefthérios Venizélos', 'Premier ministre', 'venizelos'], 7: ['Nikos Andreádis', 'Premier ministre, personnage inventé', 'inv_h'] } },
  autriche: { agress: 0.5, greed: 0.55, loyal: 0.75, v: 'flegme', who: { 0: ['Cheffe de clan', 'Nom perdu', 'clanf'], 2: ['Voccio', 'Roi du Norique', 'voccio'], 3: ['Rodolphe Iᵉʳ de Habsbourg', 'Roi des Romains', 'rodolphe'], 4: ['Ferdinand Iᵉʳ', 'Archiduc d’Autriche', 'ferdinand'], 5: ['Marie-Thérèse', 'Impératrice', 'mariet'], 6: ['François-Joseph Iᵉʳ', 'Empereur d’Autriche', 'fj'], 7: ['Karl Renner', 'Président fédéral', 'renner'] } },
  russie: { agress: 0.65, greed: 0.5, loyal: 0.65, v: 'fer', who: { 0: ['Chef de clan', 'Nom perdu', 'clan'], 2: ['Chef de Diakovo', 'Nom perdu', 'zarou'], 3: ['Alexandre Nevski', 'Grand-prince de Vladimir', 'nevski'], 4: ['Ivan IV le Terrible', 'Tsar de Russie', 'ivan'], 5: ['Catherine II', 'Impératrice de Russie', 'catherine'], 6: ['Nicolas II', 'Empereur de Russie', 'nicolas'], 7: ['Nikita Khrouchtchev', 'Premier secrétaire du Parti', 'khrou'] } },
  suede: { agress: 0.5, greed: 0.5, loyal: 0.75, v: 'flegme', who: { 0: ['Chef de clan', 'Nom perdu', 'clan'], 2: ['Roi des Suiones', 'Nom perdu', 'suione'], 3: ['Éric le Victorieux', 'Roi des Svear', 'eric'], 4: ['Gustave II Adolphe', 'Roi de Suède', 'gustave'], 5: ['Charles XIV Jean', 'Roi de Suède', 'bernadotte'], 6: ['Hjalmar Branting', 'Premier ministre', 'branting'], 7: ['Nils Ahlgren', 'Premier ministre, personnage inventé', 'erlander'] } },
  pologne: { agress: 0.5, greed: 0.45, loyal: 0.8, v: 'fier', who: { 0: ['Cheffe de clan', 'Nom perdu', 'clanf'], 2: ['Chef de Przeworsk', 'Nom perdu', 'przeworsk'], 3: ['Mieszko Iᵉʳ', 'Duc des Polanes', 'mieszko'], 4: ['Jean III Sobieski', 'Roi de Pologne', 'sobieski'], 5: ['Józef Poniatowski', 'Ministre de la Guerre', 'poniatowski'], 6: ['Józef Piłsudski', 'Maréchal de Pologne', 'pilsudski'], 7: ['Jan Zieliński', 'Premier ministre, personnage inventé', 'mazowiecki'] } },
};
const VOICES = {
  fier: { hello: 'Bienvenue, {me}. Notre terre a de la mémoire : choisis bien tes mots.', warm: 'Un ami est à notre table. Que nos peuples s’en souviennent longtemps.', cold: 'Tu viens souvent, et rarement avec de bonnes nouvelles.', yes: 'Accordé. Que l’honneur soit notre garant.', no: 'Non. Un peuple fier ne signe pas à genoux.', poor: 'Cette offre nous rabaisse tous les deux.', gift: 'Voilà un geste qui honore ton peuple. Merci.', war: 'Assez de patience. Nos drapeaux avancent, garde tes frontières.', declared: 'Soit. L’Histoire dira qui de nous deux a eu tort.', demand: 'Nos réserves baissent et les tiennes débordent. Un bon voisin partagerait.', peace: 'Trop de foyers éteints. Faisons taire les armes.', trade: 'Nos marchands s’ennuient. Donnons-leur du travail.', ally: 'Marchons ensemble : seuls, nous pesons peu, unis, nous pesons lourd.', threat: 'On nous a déjà menacés. Nous sommes toujours là.', yield: 'Prends. Mais nous n’oublierons pas ce jour.', betray: 'Tu as signé, et tu trahis. Ton nom ne vaut plus rien ici.', heurt: 'Tes soldats ont versé notre sang. Répare ce tort, ou nos armées s’en chargeront.' },
  flegme: { hello: 'Bonjour, {me}. Quelle agréable surprise. Enfin, une surprise.', warm: 'Toujours un plaisir. Votre fauteuil est près du feu.', cold: 'Encore vous. Je vous aurais volontiers fait attendre.', yes: 'Fort bien, l’affaire est entendue.', no: 'Je crains que non. Mais merci d’avoir demandé.', poor: 'Vous avez le sens de l’humour, c’est déjà cela.', gift: 'Quelle délicate attention. Nous en prenons bonne note.', war: 'C’est avec regret, et une flotte entière, que nous vous déclarons la guerre.', declared: 'Vraiment ? Un bien vilain jour pour vous.', demand: 'Une contribution serait appréciée. Très appréciée, si vous me suivez.', peace: 'Cette guerre devient ennuyeuse. Si nous y mettions fin ?', trade: 'Le commerce avant tout. J’ai ici une proposition raisonnable.', ally: 'Nous n’avons pas que des amis. Soyez l’exception.', threat: 'Des menaces, avant le dîner ? Quel manque de tenue.', yield: 'Nous paierons. La facture vous suivra longtemps.', betray: 'Votre signature n’a donc pas plus de valeur que le papier. Dommage.', heurt: 'Vos soldats se sont égarés chez nous, armes en main. Une réparation s’impose.' },
  ruse: { hello: 'Approche, {me}. Toutes les routes finissent par passer chez nous.', warm: 'Les bons amis font les bons comptes. Et nous sommes de bons amis.', cold: 'J’ai lu tes lettres, toutes, même celles qui ne m’étaient pas adressées.', yes: 'Conclu. Un accord utile vaut dix victoires.', no: 'Tentant, mais je vois le piège sous le tapis.', poor: 'Tu négocies comme on jette des miettes aux pigeons.', gift: 'Un cadeau ! Je cherche encore le calcul. En attendant, merci.', war: 'J’ai pesé la paix et la guerre. La guerre rapporte davantage.', declared: 'Tu avances ta pièce trop tôt. Je connais la suite.', demand: 'Chaque route a son péage. Le tien est arrivé à échéance.', peace: 'Une paix sage vaut mieux qu’une victoire ruineuse.', trade: 'J’ai ce qui te manque, tu as ce que je veux. Parlons.', ally: 'Deux esprits prudents ensemble : qui oserait nous défier ?', threat: 'Tu élèves la voix parce que ta main est faible.', yield: 'Accordé. Considère cela comme un prêt.', betray: 'Je m’y attendais. Mes légats sont déjà chez tes ennemis.', heurt: 'Un simple malentendu de frontière ? Mettons un prix dessus avant que d’autres s’en mêlent.' },
  fer: { hello: 'Parle franchement, {me}. Ici, on estime les faits plus que les discours.', warm: 'Ta parole a tenu. Cela compte, chez nous.', cold: 'Mes généraux ont une carte de ton pays sur leur table.', yes: 'Accepté. Un accord est un accord.', no: 'Refusé. Point suivant.', poor: 'Les chiffres ne mentent pas : cette offre est mauvaise.', gift: 'Bien reçu. Nous savons être reconnaissants.', war: 'Les discussions sont closes. Nos colonnes sont en marche.', declared: 'Nous étions prêts. L’es-tu ?', demand: 'Nos ateliers manquent de tout. Règle ta part et tout ira bien.', peace: 'Continuer coûterait plus que cela ne rapporte. Arrêtons.', trade: 'Un échange net, sans surprise. Examine-le.', ally: 'Unissons nos forces. L’ordre en sortira gagnant.', threat: 'Compte mes régiments, puis recommence ta phrase.', yield: 'La raison commande de céder. Pour l’instant.', betray: 'Un traité déchiré. La réponse sera méthodique.', heurt: 'Un accrochage, soit. Règle les dégâts, ou nous passerons à la suite.' },
  sage: { hello: 'Salut à toi, {me}. Assieds-toi : une idée claire vaut mieux qu’un long cortège.', warm: 'Avec toi, la parole a du poids. C’est rare et précieux.', cold: 'La démesure mène à la chute. Songes-y en me regardant.', yes: 'Que cela soit gravé. Nous tiendrons parole.', no: 'La mesure me conseille de refuser.', poor: 'Un échange juste ressemble à une balance. La tienne penche.', gift: 'Tu donnes sans qu’on te le demande : c’est la marque des grands.', war: 'J’ai cherché la paix aussi loin que possible. Elle s’arrête à ta porte.', declared: 'Tu choisis l’orage. Nous savons naviguer.', demand: 'Nos greniers sont vides. Aide-nous, et la cité s’en souviendra.', peace: 'Aucun triomphe ne vaut ce deuil. Déposons les armes.', trade: 'Nos navires vont et viennent. Remplissons-les ensemble.', ally: 'Des cités unies tiennent tête aux empires. Rejoins-nous.', threat: 'La peur est mauvaise conseillère, et toi mauvais orateur.', yield: 'Je cède pour épargner les miens, non par crainte.', betray: 'Tu as brisé un serment. Il n’est pas de plus lourde faute.', heurt: 'Une étincelle suffit à brûler la forêt. Répare ta faute tant qu’il est temps.' },
};
const dipInit = (S) => { const P = S.players; P.forEach((p) => { p.op = P.map(() => 0); p.treaty = P.map(() => 0); p.asked = P.map(() => 0); }); S.rel = P.map((_, i) => P.map((__, j) => (i === j || (S.o.eq === 'ensemble' && S.estHumain(i) && S.estHumain(j)) ? 2 : S.o.war ? 0 : 1))); S.inbox = []; };
const leaderOf = (p) => { const L = LEADERS[p.f]; let w = null; for (const e in L.who) if (+e <= p.era) w = L.who[e]; if (p.nj) return { agress: L.agress, greed: L.greed, loyal: L.loyal, name: p.nj, court: p.nj, title: w[0] + ', ' + (w[1] === 'Nom perdu' ? stateName(p) : w[1]), look: w[2], say: VOICES[L.v] }; return { agress: L.agress, greed: L.greed, loyal: L.loyal, name: w[0], court: w[1] === 'Nom perdu' ? w[0] + ' (' + stateName(p) + ')' : w[0], title: w[1] === 'Nom perdu' ? stateName(p) + ', nom perdu' : w[1], look: w[2], say: VOICES[L.v] }; };
const dipSay = (S, p, key, to) => leaderOf(p).say[key].replace('{me}', S.estHumain(to) ? 'voisin' : stateName(S.players[to]));
const might = (S, i) => { let v = 0; for (const u of S.units.values()) if (u.o === i && u.t !== 'colon' && !(UNITS[u.t].cls === 'nav' && !UNITS[u.t].atk)) { const c = UNITS[u.t].cost, k = MM.pow(1.35, u.e); v += k * ( (c.food || 0) + (c.wood || 0) + (c.gold || 0) * 1.4); } for (const b of S.blds.values()) if (b.o === i && b.p >= 1 && BUILDINGS[b.t].atk) v += 120; return v + 80; };
const addOp = (S, i, j, v) => { const p = S.players[i]; p.op[j] = clamp(p.op[j] + v, -100, 100); };
const mood = (v) => (v > 45 ? 'Chaleureux' : v > 15 ? 'Bienveillant' : v > -15 ? 'Réservé' : v > -45 ? 'Méfiant' : 'Hostile');

function setRel(S, a, b, r, how) {
  if (r === 0 && S.enPaix()) return; // paix de départ
  const old = S.rel[a][b]; if (old === r) return; S.rel[a][b] = S.rel[b][a] = r;
  if (r > 0) { S.players[a].treaty[b] = S.players[b].treaty[a] = S.t + TREATY; for (const u of S.units.values()) if ((u.o === a || u.o === b) && (u.ord.k === 'atk' || u.sub)) { const e = S.get(u.ord.id || u.sub); if (e && (e.o === a || e.o === b)) S.set(u, { k: 'idle' }); } }
  else { S.players[a].alarm = S.players[a].alarm || 0; }
  S.ev.push({ k: 'rel', a, b, r, old, how }); S.dirty = true;
}
function declareWar(S, a, b) { // a attaque b
  if (S.enPaix()) return false;
  const pact = S.rel[a][b] === 2 || S.players[a].treaty[b] > S.t; setRel(S, a, b, 0); addOp(S, b, a, pact ? -70 : -45);
  if (pact) S.players.forEach((p) => { if (p.i !== a && p.i !== b) addOp(S, p.i, a, -20); });
  S.players.forEach((p) => { if (p.i !== a && p.i !== b && p.alive && S.rel[p.i][b] === 2 && S.rel[p.i][a] === 1 && p.ai) setRel(S, p.i, a, 0, 'ally'); });
  return pact;
}
const canAlly = (S) => S.players.filter((p) => p.alive).length > 2;
const trucePrice = (S, ai, to) => { const r = might(S, ai) / might(S, to); return Math.max(0, Math.round((40 + r * 90 - S.players[ai].op[to]) / 10) * 10); };

/* Le joueur propose quelque chose à un ordinateur. Retourne {ok, text}. */
function dipPropose(S, from, to, kind, d = {}) {
  const me = S.players[from], p = S.players[to], L = leaderOf(p), op = p.op[from], say = (k, ok) => ({ ok: !!ok, text: dipSay(S, p, k, from), key: k }), ratio = might(S, from) / might(S, to);
  if (!p.ai) return dipHumain(S, from, to, kind, d);
  switch (kind) {
    case 'gift': if (me[d.res] < d.amt) return { ok: false, text: 'Tu n’as pas assez de ressources.' }; me[d.res] -= d.amt; p[d.res] += d.amt; addOp(S, to, from, (d.amt / 100) * (d.res === 'gold' ? 14 : 9) * (1 + L.greed * 0.4)); return say('gift', 1);
    case 'peace': { if (S.rel[from][to]) return say('warm', 1); const c = trucePrice(S, to, from); if (d.gold) { if (me.gold < c) return { ok: false, text: 'Il te faudrait ' + c + ' or.' }; if (op < -92) return say('no'); me.gold -= c; p.gold += c; addOp(S, to, from, 25); setRel(S, from, to, 1); return say('peace', 1); } if (ratio > 1.5 + L.agress * 0.5 || op > 0) { setRel(S, from, to, 1); addOp(S, to, from, 10); return say('peace', 1); } addOp(S, to, from, -1); return say('no'); }
    case 'ally': if (!canAlly(S)) return { ok: false, text: 'Nous ne sommes plus que deux. Il n’y aura qu’un seul trône.' }; if (op > 48 - (S.players.some((q) => q.alive && S.rel[to][q.i] === 0 && S.rel[from][q.i] === 0) ? 22 : 0)) { setRel(S, from, to, 2); addOp(S, to, from, 15); return say('ally', 1); } return say('no');
    case 'trade': { const v = { food: 1, wood: 1, stone: 1.3, gold: 1.5, fer: 1.6, charbon: 1.6, petrole: 1.9 }, gain = (d.give * v[d.gr]) / (d.take * v[d.tr]); if (me[d.gr] < d.give) return { ok: false, text: 'Tu n’as pas assez de ressources.' }; if (S.rel[from][to] === 0) return say('no'); if (p[d.tr] < d.take + 60) return { ok: false, text: 'Je n’ai pas cela en réserve.' }; if (gain < 1.15 + L.greed * 0.3 - op / 180) return say('poor'); me[d.gr] -= d.give; p[d.gr] += d.give; p[d.tr] -= d.take; me[d.tr] += d.take; addOp(S, to, from, 5 + gain * 2); return say('yes', 1); }
    case 'threat': if (S.t < p.asked[from]) { addOp(S, to, from, -6); return say('threat'); } p.asked[from] = S.t + 150; if (ratio > 1.7 + L.agress * 0.8 && p.gold > 60) { const g = Math.round(Math.min(250, p.gold * 0.5)); p.gold -= g; me.gold += g; addOp(S, to, from, -18); const r = say('yield', 1); r.gain = g; return r; } addOp(S, to, from, -14); return say('threat');
    case 'join': { const x = S.players[d.vs]; if (S.enPaix()) return { ok: false, text: 'La paix de départ nous lie encore. Reviens plus tard.' }; if (S.rel[to][x.i] === 0) return say('yes', 1); if (S.rel[from][to] === 2 || (op > 30 && p.op[x.i] < 10)) { declareWar(S, to, x.i); return say('yes', 1); } return say('no'); }
    case 'war': { if (S.enPaix()) return { ok: false, text: 'La paix de départ nous lie encore. Reviens plus tard.' }; const pact = declareWar(S, from, to); return say(pact ? 'betray' : 'declared', 1); }
  }
}
/* Entre deux joueurs humains : un présent ou une guerre prend effet aussitôt, le reste attend la réponse de l'autre. */
function dipHumain(S, from, to, kind, d) {
  const me = S.players[from], p = S.players[to], nom = p.nj || stateName(p), envoi = (k, key, o) => (mail(S, from, to, k, key, o) ? { ok: true, text: 'Ton message est parti. Réponse attendue de ' + nom + '.' } : { ok: false, text: 'Ton message précédent attend encore sa réponse.' });
  if (kind === 'gift') { if (me[d.res] < d.amt) return { ok: false, text: 'Tu n’as pas assez de ressources.' }; me[d.res] -= d.amt; p[d.res] += d.amt; S.ev.push({ k: 'don', a: to, de: from, res: d.res, amt: d.amt }); return { ok: true, text: 'Ton présent est arrivé.' }; }
  if (kind === 'war') { if (S.enPaix()) return { ok: false, text: 'La paix de départ vous lie encore.' }; declareWar(S, from, to); mail(S, from, to, 'war', 'war'); return { ok: true, text: 'La guerre est déclarée.' }; }
  if (kind === 'peace') return S.rel[from][to] ? { ok: true, text: 'Vous êtes déjà en paix.' } : envoi('peace', 'peace');
  if (kind === 'ally') return canAlly(S) ? envoi('ally', 'ally') : { ok: false, text: 'Vous n’êtes plus que deux. Il n’y aura qu’un seul trône.' };
  if (kind === 'trade') return me[d.gr] < d.give ? { ok: false, text: 'Tu n’as pas assez de ressources.' } : envoi('trade', 'trade', { tr: d.gr, take: d.give, gr: d.tr, give: d.take });
  if (kind === 'threat') return envoi('demand', 'demand', { res: 'gold', amt: 100 });
  return { ok: false, text: 'Impossible.' };
}
/* Réponse du joueur à une demande reçue. */
function dipAnswer(S, m, ok) {
  const p = S.players[m.from], H = m.to ?? S.human, me = S.players[H]; m.done = 1; if (!p.alive) { S.inbox = S.inbox.filter((x) => x !== m); return ''; } if (!p.ai) S.ev.push({ k: 'rep', a: m.from, de: H, kind: m.kind, ok }); S.inbox = S.inbox.filter((x) => x !== m);
  if (m.kind === 'demand') { if (ok && me[m.res] >= m.amt) { me[m.res] -= m.amt; p[m.res] += m.amt; addOp(S, m.from, H, 22); return dipSay(S, p, 'gift', H); } addOp(S, m.from, H, -18); return dipSay(S, p, 'cold', H); }
  if (m.kind === 'repar') return repare(S, m, H, ok); // heurts.js
  if (m.kind === 'peace') { if (ok) { setRel(S, m.from, H, 1); addOp(S, m.from, H, 15); return dipSay(S, p, 'yes', H); } return dipSay(S, p, 'no', H); }
  if (m.kind === 'ally') { if (ok) { setRel(S, m.from, H, 2); addOp(S, m.from, H, 15); return dipSay(S, p, 'yes', H); } addOp(S, m.from, H, -6); return dipSay(S, p, 'cold', H); }
  if (m.kind === 'trade') { if (ok && me[m.gr] >= m.give && p[m.tr] >= m.take) { me[m.gr] -= m.give; p[m.gr] += m.give; p[m.tr] -= m.take; me[m.tr] += m.take; addOp(S, m.from, H, 9); return dipSay(S, p, 'yes', H); } return dipSay(S, p, 'no', H); }
  return '';
}
const mail = (S, from, to, kind, key, o = {}) => { if (S.inbox.some((m) => m.from === from && (m.to ?? S.human) === to)) return false; S.players[to].mailG = S.t + 45; // à plus de quatre, les messagers se succèdent sans se bousculer
  const m = { id: S.nextId++, from, to, kind, text: dipSay(S, S.players[from], key, to), t: S.t, ...o }; if (kind !== 'war') S.inbox.push(m); S.ev.push({ k: 'mail', m }); return true; };
const courrier = (S) => S.inbox.filter((m) => (m.to ?? S.human) === S.human); // ce que le joueur de cet appareil a reçu

/* Réflexion diplomatique d'un ordinateur, toutes les 8 s environ. */
function dipThink(S, p) {
  const L = leaderOf(p), me = might(S, p.i), D = DIFF[S.o.diff];
  S.inbox = S.inbox.filter((m) => S.t - m.t < 90);
  for (const q of S.players) {
    if (q === p || !q.alive) continue; const j = q.i, r = S.rel[p.i][j], ratio = me / might(S, j); let drift = r === 2 ? 0.5 * L.loyal : r === 1 ? 0.15 - L.agress * 0.5 : -0.1;
    const cairns = S.cairns.filter((c) => c.o === j).length; drift -= cairns > S.cairns.length / 2 ? 0.6 : 0; if (q.wonder > 0 || q.rich > 0) drift -= 5; if (S.players.some((x) => x !== p && x !== q && x.alive && S.rel[p.i][x.i] === 0 && S.rel[j][x.i] === 0)) drift += 0.7;
    addOp(S, p.i, j, drift);
    const foule = S.players.length > 4, talk = !q.ai && S.t > (p.mailT || 100) && (!foule || S.t > (q.mailG || 0));
    if (r === 0 && S.t - (p.warT || 0) > 150 && (!D.declare || ratio < 0.6 || (ratio < 1.1 && S.rng.next() < 0.03))) { if (!q.ai) { if (talk) { p.mailT = S.t + 100; mail(S, p.i, j, 'peace', 'peace'); } } else if (S.players[j].ai && canAlly(S) && S.rng.next() < 0.3) setRel(S, p.i, j, 1); }
    if (talk && r > 0) {
      const x = S.rng.next(); p.mailT = S.t + 70 + S.rng.range(0, 60);
      if (r === 1 && canAlly(S) && p.op[j] > 40) mail(S, p.i, j, 'ally', 'ally');
      else if (D.declare && x < 0.4 && ratio > 0.9 && r === 1) { const res = S.rng.pick(p.era ? ['food', 'wood', 'gold'] : ['food', 'wood']), amt = 50 + 25 * p.era + 25 * Math.round(L.greed * 2); mail(S, p.i, j, 'demand', 'demand', { res, amt }); }
      else if (x < 0.85) { const o = RES.slice().sort((a, b) => p[b] - p[a]), tr = o[0], gr = o[3]; if (p[tr] > 260) mail(S, p.i, j, 'trade', 'trade', { tr, take: 100, gr, give: tr === 'gold' ? 130 : gr === 'gold' ? 60 : 90 }); }
    }
  }
}
/* L'ordinateur a une armée prête et personne à combattre : choisit s'il rompt la paix. */
function dipSeekWar(S, p) {
  if (p.garde || S.enPaix() || !DIFF[S.o.diff].declare) return;
  const L = leaderOf(p), meute = S.players.length > 4 ? DIFF[S.o.diff].meute : 9; const riche = ecoReste(S) < regle(S.o, 'duree') * 30 ? ecoOrdre(S)[0] : -1; let best = null, bs = 1e9; // meute : à plus de quatre joueurs, nombre de peuples qui s'acharnent en même temps sur le même
  for (const q of S.players) { if (q === p || !q.alive || S.rel[p.i][q.i] === 0 || p.treaty[q.i] > S.t || (S.rel[p.i][q.i] === 2 && p.op[q.i] > -20)) continue; if (S.players.filter((x) => x !== q && x.alive && S.rel[x.i][q.i] === 0).length >= meute) continue; const v = p.op[q.i] - L.agress * 30 - (might(S, p.i) / might(S, q.i)) * 14 + (S.rel[p.i][q.i] === 2 ? 40 : 0) - (q.i === riche ? 25 : 0); if (v < bs) { bs = v; best = q; } }
  if (!best || bs > 0) return; if (aiHeurt(S, p, best)) return; p.warT = S.t; declareWar(S, p.i, best.i); if (!best.ai) mail(S, p.i, best.i, 'war', 'war');
}
