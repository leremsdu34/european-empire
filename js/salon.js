/* European Empire — jeu en ligne : liste des parties, salon d'attente, départ, retour après une coupure, messages entre joueurs.
   Tout ce qui vient d'un autre appareil est vérifié ici avant de servir : noms nettoyés, réglages repris un par un dans nos tables, photo de partie passée au crible. */
'use strict';
const nomPropre = (t) => String(t ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const motPropre = (t) => String(t ?? '').replace(/[<>&"`\\\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, 140);
const sain = (v, n = 0) => (typeof v === 'string' ? v.length < 600 && !/[<>&"`]/.test(v) : v === null || typeof v !== 'object' ? true : n < 14 && Object.keys(v).every((k) => k.length < 40 && !/^(__proto__|constructor|prototype)$/.test(k) && !/[<>&"`]/.test(k) && sain(v[k], n + 1)));
const EQUIPES = { chacun: ['Chacun pour soi', 'Les alliances se négocient pendant la partie'], ensemble: ['Joueurs alliés', 'Les joueurs sont alliés dès le départ contre l’ordinateur et gagnent ensemble'] };
const VITESSES = [[0.75, 'Lente'], [1, 'Normale'], [1.5, 'Rapide']];
const deNom = (n) => (/^[aeiouyàâäéèêëîïôöùûüœæ]/i.test(n) ? 'd’' : 'de ') + n; // Partie d’Ana, partie de Zoé
const CODE = /^[a-z0-9]{4,12}$/, hasard = (n) => Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');

/* le canal d'une partie : une salle à part, ou à défaut la salle commune */
class Canal {
  constructor(salle, code, commune) { this.salle = salle; this.code = code; this.commune = commune; this.cles = new Set(); this.vuOk = Date.now(); }
  publier(o) { const p = { ...o, c: this.code }; for (const k of this.cles) if (!(k in p)) p[k] = null; for (const k in p) this.cles.add(k); this.salle.presence(p).catch((e) => { this.refus = String((e && e.message) || e); }); }
  pairs() { return this.salle.peers().filter((q) => q.kind === 'viewer' && q.presence && q.presence.c === this.code).map((q) => ({ p: q.presence, vu: q.updatedAt, moi: q.sameTab, peer: q.peer })); }
  joint() { const t = Date.now(); if (this.salle.connected()) { this.vuOk = t; return true; } return t - this.vuOk < 2000; }
  ferme() { const p = {}; for (const k of this.cles) p[k] = null; this.cles.clear(); if (this.commune) this.salle.presence(p).catch(() => {}); else this.salle.leave().catch(() => {}); }
}

const LIGNE = {
  salle: null, ok: null, canal: null, hote: false, go: null, mots: [], vue: '',
  /* ---------- qui je suis ---------- */
  init() {
    let pid = G.store('pid'); if (typeof pid !== 'string' || !/^[a-z0-9]{10}$/.test(pid)) G.store('pid', JSON.stringify((pid = hasard(10)))); const m = G.store('joueur') || {};
    this.moi = { pid, nt: Date.now(), nom: nomPropre(m.nom), f: PEUPLES.includes(m.f) ? m.f : G.cfg.f, col: Number.isInteger(m.col) && m.col >= 0 && m.col < 8 ? m.col : G.cfg.cols[0] }; this.cfg = reglesSaines({ ...G.cfg, ia: 1, eq: 'chacun', vit: 1, ...(G.store('ligne-cfg') || {}) });
    $('att').lastElementChild.onclick = () => { if (G.net) G.net.ordre('pause', []); }; const use = window.claude && window.claude.use; if (!use) { this.ok = false; return; }
    Promise.resolve(use.call(window.claude, 'room')).then((r) => { if (!r) { this.ok = false; return this.maj(); } this.salle = r; this.ok = true; const fin = () => { this.ok = false; this.maj(); }; r.onPeers(() => this.maj(), fin); r.onConnection(() => this.maj(), fin); this.maj(); }, () => { this.ok = false; this.maj(); });
    setInterval(() => this.fond(), 250);
  },
  garde() { G.store('joueur', { nom: this.moi.nom, f: this.moi.f, col: this.moi.col }); },
  dossier() { const d = G.store('ligne'); if (!d || !d.go || Date.now() - d.t > 4 * 3600e3) return null; const go = ouvertureSaine(d.go); return go && go.j.some((q) => q.pid === this.moi.pid) ? { ...d, go } : null; },
  /* ---------- liste des parties ---------- */
  parties() { if (!this.ok) return []; const L = []; for (const q of this.salle.peers()) { const s = q.presence && q.presence.salon; if (q.sameTab || q.kind !== 'viewer' || !s || typeof s !== 'object' || !CODE.test(s.c) || !MAPS[s.k] || !Number.isInteger(s.n) || !Number.isInteger(s.m)) continue; L.push({ c: s.c, nom: nomPropre(s.h) || 'Joueur', k: s.k, n: clamp(s.n, 1, 8), m: clamp(s.m, 2, 8) }); } return L; },
  ouvre() {
    this.vue = 'liste'; const m = $('menu'), d = this.dossier(); m.className = 'scr set lig'; m.hidden = false; m.scrollTop = 0;
    m.innerHTML = '<div class="wrap"><h2>Jouer en ligne</h2><label class="nom"><span>Ton nom de joueur</span><input id="l-nom" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Par exemple : Camille"></label><p class="sm" id="l-etat" role="status"></p>' + (d ? '<button class="btn" id="l-ret">Revenir dans ma partie en cours</button>' : '') + '<h3>Parties qui attendent des joueurs</h3><div id="l-par"></div><button class="btn go" id="l-cree">Créer une partie</button><h3>Inviter des amis</h3><p>Chaque joueur a besoin de son propre compte Claude et d’une invitation à cette page. Le lien seul ne suffit pas.</p><claude-share hidden><button class="btn">Inviter quelqu’un</button></claude-share><p class="sm">Partage la page avec l’adresse de ton ami, envoie-lui le lien, puis retrouvez-vous ici. Téléphone, tablette et ordinateur jouent ensemble.</p><div class="foot"><button class="btn" id="l-non">Retour</button></div></div>';
    const e = $('l-nom'); e.value = this.moi.nom; e.oninput = () => { this.moi.nom = nomPropre(e.value); this.garde(); this.maj(); }; m.onclick = null; $('l-non').onclick = () => { this.vue = ''; G.home(); }; $('l-cree').onclick = () => this.cree(); if (d) $('l-ret').onclick = () => this.retour(d);
    $('l-par').onclick = (ev) => { const b = ev.target.closest('[data-j]'); if (b) this.rejoint(b.dataset.j); }; this.maj();
  },
  manque() { if (this.moi.nom.length >= 2) return false; const e = $('l-nom'); if (e) { e.focus(); e.classList.add('faux'); } this.dit('Choisis d’abord un nom d’au moins deux lettres.'); return true; },
  dit(t) { this.avis = t; clearTimeout(this.avT); this.avT = setTimeout(() => { this.avis = ''; this.maj(); }, 6000); this.maj(); },
  async entre(code) { // une salle par partie ; si la plateforme la refuse, la salle commune fait l'affaire
    const D = this.depart; if (D) { clearInterval(D.k); this.depart = null; if (D.c.code === code) return (this.canal = D.c); D.c.ferme(); } // on revient avant la fin des adieux
    if (this.canal) this.canal.ferme(); let s = this.salle, commune = true; try { s = await this.salle.join('ee-' + code); commune = false; } catch (e) { if (e && e.code !== 'not_permitted' && e.code !== 'limit_reached' && e.code !== 'upstream_error') throw e; } this.canal = new Canal(s, code, commune); if (!commune) s.onPeers(() => this.maj(), () => {}); return this.canal;
  },
  async cree() { if (!this.ok || this.manque() || this.occupe) return; this.occupe = true; try { await this.entre(hasard(6)); this.hote = true; this.vueCfg = null; this.pret = true; this.salon(); } catch (e) { this.dit('La partie n’a pas pu s’ouvrir. Réessaie dans un instant.'); } this.occupe = false; },
  async rejoint(code) { if (!this.ok || !CODE.test(code) || this.manque() || this.occupe) return; this.occupe = true; try { await this.entre(code); this.hote = false; this.pret = false; this.pl = null; this.depuis = Date.now(); this.choisi = 0; this.salon(); } catch (e) { this.dit('Impossible d’entrer dans cette partie. Réessaie dans un instant.'); } this.occupe = false; },
  /* ---------- salon d'attente ---------- */
  salon() {
    this.vue = 'salon'; this.go = null; this.avis = ''; this.h1 = this.h2 = ''; const m = $('menu'); m.className = 'scr set lig'; m.hidden = false; m.scrollTop = 0;
    m.innerHTML = '<div class="wrap"><h2 id="l-t"></h2><p class="sm" id="l-etat" role="status"></p><div id="l-j"></div><claude-share hidden><button class="btn">Inviter quelqu’un</button></claude-share><div id="l-r"></div><div class="foot"><button class="btn" id="l-non">Quitter</button><button class="btn go" id="l-ok"></button></div></div>';
    $('l-non').onclick = () => this.sort(); $('l-ok').onclick = () => { if (this.hote) this.lance(); else { this.pret = !this.pret; this.maj(); } };
    m.onclick = (e) => {
      const t = e.target.closest('button'), d = t && t.dataset; if (!t || t.id || !this.canal) return; Snd.start(); Snd.play('tap'); const moi = this.moi, pris = (this.pl || []).filter((q) => q.pid !== moi.pid);
      if (d.e) { let i = PEUPLES.indexOf(this.monF()); for (let k = 0; k < 8; k++) { i = (i + +d.e + PEUPLES.length) % PEUPLES.length; if (!horsCarte((this.vueCfg || this.cfg).map, PEUPLES[i])) break; } moi.f = PEUPLES[i]; this.choisi = 1; } else if (d.tc) { if (!pris.some((q) => q.col === +d.tc)) moi.col = +d.tc; }
      else if (this.hote && d.k === 'map' && MAPS[d.v] && joueursMax(d.v) < pris.length + 1) this.dit('Cette carte se joue à ' + joueursMax(d.v) + ' au plus.');
      else if (this.hote && d.k) { const c = this.cfg; if (d.k === 'vic' || d.k.startsWith('r:')) { if (!UI.regleSet(c, d.k, d.v)) this.dit('Garde au moins un type de victoire.'); } else c[d.k] = ['ia', 'era', 'vit'].includes(d.k) ? +d.v : d.v; this.cfg = reglesSaines(c); if (d.k === 'map' || d.k === 'size') this.cfg.size = tailleMin(this.cfg.map, this.cfg.size); if (d.k === 'ia' || d.k === 'size' || d.k === 'map') this.tailles(d.k); G.store('ligne-cfg', this.cfg); }
      this.garde(); this.maj();
    }; this.maj();
  },
  monF() { const q = (this.pl || []).find((x) => x.pid === this.moi.pid); return q ? q.f : this.moi.f; },
  tailles(k) { const c = this.cfg, n = this.pl ? this.pl.length : 1, noms = Object.keys(SIZES); c.ia = Math.max(0, Math.min(c.ia, joueursMax(c.map) - n)); if (n + c.ia <= SIZES[c.size].max) return; if (k === 'size') c.ia = Math.max(0, SIZES[c.size].max - n); if (n + c.ia > SIZES[c.size].max) { c.ia = Math.min(c.ia, 8 - n); c.size = noms.find((q) => SIZES[q].max >= n + c.ia); } },
  joueurs() { // l'hôte tranche : une couleur par joueur ; le pays choisi exprès peut être partagé, sinon chacun reçoit un pays libre
    const L = [{ pid: this.moi.pid, nom: this.moi.nom, f: this.moi.f, col: this.moi.col, pret: 1, ch: 1 }]; for (const { p, moi } of this.canal.pairs()) if (!moi && p.r === 'invite' && typeof p.pid === 'string' && /^[a-z0-9]{10}$/.test(p.pid) && L.length < joueursMax(this.cfg.map) && !L.some((q) => q.pid === p.pid)) L.push({ pid: p.pid, nom: nomPropre(p.nom) || 'Joueur', f: PEUPLES.includes(p.f) ? p.f : PEUPLES[0], col: Number.isInteger(p.col) && p.col >= 0 && p.col < 8 ? p.col : 0, pret: p.pret ? 1 : 0, ch: p.ch ? 1 : 0 });
    const F = new Set(), C = new Set(); const ici = PEUPLES.filter((f) => !horsCarte(this.cfg.map, f)); for (const q of L) if (q.ch && ici.includes(q.f)) F.add(q.f); for (const q of L) { if (!ici.includes(q.f) || (!q.ch && F.has(q.f))) q.f = ici.find((f) => !F.has(f) && !L.some((x) => x.f === f)) || ici.find((f) => !F.has(f)) || ici[0]; F.add(q.f); while (C.has(q.col)) q.col = (q.col + 1) % 8; C.add(q.col); } return L;
  },
  maj() { // rappelé à chaque changement dans la salle
    if (!this.vue) { const e = $('m-ln'); if (e && G.state === 'menu') { const n = this.parties().length; e.textContent = n || ''; e.parentElement.setAttribute('aria-label', 'Jouer en ligne' + (n ? ', ' + (n > 1 ? n + ' parties ouvertes' : '1 partie ouverte') : '')); } return; }
    const et = $('l-etat'), dit = (t) => { if (et && et.textContent !== t) et.textContent = t; }, joint = this.ok && this.salle.connected(), pose = (id, h, k) => { if (this[k] !== h) { this[k] = h; $(id).innerHTML = h; } };
    if (this.vue === 'liste') {
      dit(this.avis || (this.ok === null ? 'Connexion en cours…' : !this.ok ? 'Le jeu en ligne n’est pas disponible ici. Ouvre cette page depuis ton compte Claude, avec une invitation si elle n’est pas à toi.' : joint ? 'Connecté.' : 'Connexion en cours…')); $('l-cree').disabled = !joint; const r = $('l-ret'); if (r) r.disabled = !joint;
      const L = this.parties(), h = L.length ? L.map((s) => '<button class="pw" data-j="' + s.c + '"' + (s.n >= s.m ? ' disabled' : '') + '><div><h3>Partie ' + esc(deNom(s.nom)) + '</h3><p>' + MAPS[s.k].name + ', ' + s.n + ' sur ' + s.m + ' joueurs</p></div><em>' + (s.n >= s.m ? 'Complète' : 'Rejoindre') + '</em></button>').join('') : '<p class="sm">Aucune pour le moment. Crée la tienne, tes amis la verront ici.</p>'; if (this.h0 !== h || !$('l-par').innerHTML) { this.h0 = h; $('l-par').innerHTML = h; } return;
    }
    if (this.vue !== 'salon' || !this.canal) return; const moi = this.moi, P = this.canal.pairs(); let cfg = this.cfg, H = null;
    if (this.hote) { this.pl = this.joueurs(); this.tailles(''); cfg = this.cfg; const pub = { r: 'hote', pid: moi.pid, nt: moi.nt, nom: moi.nom, cfg, pl: this.pl.map((q) => [q.pid, q.nom, q.f, q.col, q.pret]) }; this.annonce(pub, { c: this.canal.code, h: moi.nom, k: cfg.map, n: this.pl.length, m: Math.max(2, joueursMax(cfg.map, cfg.size) - cfg.ia) }); }
    else {
      H = P.find((q) => !q.moi && (q.p.r === 'hote' || (q.p.go && q.p.H))); this.annonce({ r: 'invite', pid: moi.pid, nt: moi.nt, nom: moi.nom, f: moi.f, col: moi.col, ch: this.choisi ? 1 : 0, pret: this.pret ? 1 : 0 }, null);
      if (H && H.p.go) { const go = ouvertureSaine(H.p.go); if (go && go.j.some((q) => q.pid === moi.pid) && go.id !== this.jouee) return this.demarre(go); if (H.p.r !== 'hote') H = null; }
      if (H) { this.vuH = Date.now(); cfg = this.vueCfg = reglesSaines(H.p.cfg || {}); this.pl = (Array.isArray(H.p.pl) ? H.p.pl : []).slice(0, 8).filter((q) => Array.isArray(q) && typeof q[0] === 'string' && PEUPLES.includes(q[2]) && Number.isInteger(q[3]) && COULEURS[q[3]]).map((q) => ({ pid: q[0], nom: nomPropre(q[1]) || 'Joueur', f: q[2], col: q[3], pret: q[4] ? 1 : 0 })); } else { clearTimeout(this.hT); this.hT = setTimeout(() => this.maj(), 1500); }
    }
    const L = this.pl || [], tous = L.every((q) => q.pret), perdu = !this.hote && !H && Date.now() - Math.max(this.vuH || 0, this.depuis || 0) > 6000, F = (d) => '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="' + (d < 0 ? 'M15 5 8 12l7 7' : 'm9 5 7 7-7 7') + '"/></svg>';
    $('l-t').textContent = this.hote ? 'Ta partie' : L[0] ? 'Partie ' + deNom(L[0].nom) : 'Salon'; dit(this.avis || (!joint ? 'Connexion perdue, nouvel essai…' : perdu ? 'Le créateur de la partie est parti. Quitte ce salon pour en choisir un autre.' : !L.length ? 'Entrée dans le salon…' : this.hote ? (L.length < 2 ? 'En attente d’un ami. Ta partie apparaît chez toutes les personnes invitées.' : tous ? 'Tout le monde est prêt.' : 'Tout le monde n’est pas encore prêt.') : this.pret ? 'La partie commence dès que son créateur la lance.' : 'Choisis ton pays, puis touche Je suis prêt.'));
    pose('l-j', L.map((q) => { const m = q.pid === moi.pid, e = '<img alt="" src="' + ecu(q.f, COULEURS[q.col].hex) + '">'; return '<div class="lj' + (m ? ' moi' : '') + '">' + e + '<div><b>' + esc(q.nom) + '</b><small>' + FACTIONS[q.f].name + (m ? '' : q.pret ? ', prêt' : ', se prépare') + '</small></div>' + (m ? '<span class="fl2"><button data-e="-1" aria-label="Pays précédent">' + F(-1) + '</button><button data-e="1" aria-label="Pays suivant">' + F(1) + '</button></span><p>' + COULEURS.map((c, k) => '<button data-tc="' + k + '" aria-label="' + c.name + '" aria-pressed="' + (k === q.col) + '" style="background:' + hexa(c.hex) + '"' + (L.some((x) => x !== q && x.col === k) ? ' disabled' : '') + '></button>').join('') + '</p>' : '') + '</div>'; }).join('') + (L.length ? '<p class="sm">Plusieurs joueurs peuvent prendre le même pays.</p>' : ''), 'h1');
    pose('l-r', this.hote ? this.reglages(cfg, L.length) : H ? this.resume(cfg) : '', 'h2'); const b = $('l-ok'); b.textContent = this.hote ? 'Commencer' : this.pret ? 'Pas encore prêt' : 'Je suis prêt'; b.disabled = !joint || (this.hote ? L.length < 2 || !tous : !H); b.classList.toggle('go', this.hote || !this.pret);
  },
  annonce(p, salon) { const t = JSON.stringify([p, salon]); if (t === this.der) return; this.der = t; this.canal.publier(p); if (this.canal.commune) this.canal.cles.add('salon'); this.salle.presence({ salon }).catch(() => {}); },
  reglages(c, n) {
    const l = (t, k, v) => UI.ligne(t, 'data-k="' + k + '"', v, c[k]), ia = []; for (let i = n < 2 ? 0 : c.eq === 'ensemble' ? 1 : 0; i <= joueursMax(c.map) - n; i++) ia.push([i, i ? String(i) : 'Aucun']);
    return '<h3>Réglages</h3>' + l('Carte', 'map', Object.entries(MAPS).map(([k, v]) => [k, v.name])) + l('Grandeur', 'size', Object.entries(SIZES).map(([k, v]) => [k, v.name])) + l('Peuples de l’ordinateur', 'ia', ia) + (c.ia ? l('Difficulté', 'diff', Object.entries(DIFF).map(([k, v]) => [k, v.name])) : '') + l('Équipes', 'eq', Object.entries(EQUIPES).map(([k, v]) => [k, v[0]])) + '<p class="sm">' + EQUIPES[c.eq][1] + '</p>' + l('Époque de départ', 'era', ERAS.map((e, i) => [i, e.short])) + l('Vitesse', 'vit', VITESSES) + '<h3>Victoire</h3>' + UI.regles(c, 'vic') + Object.keys(REGLES).filter((k) => !REGLES[k].si || vicOn(c, REGLES[k].si)).map((k) => UI.regles(c, k, n + c.ia)).join('');
  },
  resume(c) { const d = (t, v) => '<dt>' + t + '</dt><dd>' + v + '</dd>'; return '<h3>Réglages choisis par le créateur</h3><dl class="rs">' + d('Carte', MAPS[c.map].name + ', ' + SIZES[c.size].name.toLowerCase()) + d('Peuples de l’ordinateur', c.ia ? c.ia + ', ' + DIFF[c.diff].name.toLowerCase() : 'Aucun') + d('Équipes', EQUIPES[c.eq][0]) + d('Époque de départ', ERAS[c.era].short) + d('Victoire', Object.keys(VICTOIRES).filter((k) => vicOn(c, k)).map((k) => VICTOIRES[k][0]).join(', ')) + Object.keys(REGLES).filter((k) => regle(c, k) !== REGLES[k].d && (!REGLES[k].si || vicOn(c, REGLES[k].si))).map((k) => d(REGLES[k].t, REGLES[k].o.find((o) => o[0] === regle(c, k))[1])).join('') + '</dl>'; },
  sort() { if (this.salle) this.salle.presence({ salon: null }).catch(() => {}); if (this.canal) this.canal.ferme(); this.canal = null; this.der = ''; this.pl = null; this.hote = false; this.ouvre(); },
  /* ---------- départ ---------- */
  lance() {
    const L = (this.pl = this.joueurs()), c = this.cfg; if (L.length < 2 || !L.every((q) => q.pret)) return; const libres = PEUPLES.filter((f) => !horsCarte(c.map, f) && !L.some((q) => q.f === f)).map((f) => [Math.random(), f]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), cols = L.map((q) => q.col); for (let k = 0; k < 8; k++) if (!cols.includes(k)) cols.push(k);
    const go = ouvertureSaine({ id: this.canal.code + '-' + hasard(5), vit: c.vit, j: L.map((q) => ({ pid: q.pid, nom: q.nom })), o: { n: SIZES[c.size].n, map: c.map, seed: (Math.random() * 1e9) | 0, diff: c.diff, era: c.era, factions: [...L.map((q) => q.f), ...libres.slice(0, c.ia)], vic: c.vic, r: c.eq === 'ensemble' ? { ...c.r, allies: 1 } : c.r, cols, eq: c.eq } }); if (go) this.demarre(go);
  },
  demarre(go) {
    this.vue = ''; this.go = go; this.jouee = go.id; this.mots = []; this.der = ''; this.salle.presence({ salon: null }).catch(() => {}); G.store('ligne', { go, t: Date.now() }); const N = this.reseau(go); N.prepare(); $('load').hidden = false; $('load').firstElementChild.textContent = 'Les éclaireurs partent…'; Snd.start();
    setTimeout(() => { const S = new Sim({ ...copie(go.o), human: N.slot }); G.net = N; this.avant = Date.now(); G.begin(S, { quest: -1 }); N.commence(S); $('load').hidden = true; }, 260); // l'annonce part avant ce long calcul
  },
  reseau(go) {
    const nom = (i) => (go.j[i] ? go.j[i].nom : ''), N = new Reseau(this.canal, this.moi, go, {
      absent: (i) => i !== N.slot && UI.toast(nom(i) + ' ne répond plus. L’ordinateur garde son peuple', 'bad'), sorti: (i) => i !== N.slot && UI.toast(nom(i) + ' a quitté la partie. L’ordinateur garde son peuple', 'bad'), revenu: (i) => UI.toast(i === N.slot ? 'Te revoilà aux commandes de ton peuple' : nom(i) + ' est de retour', 'good'),
      pause: (i, o) => UI.toast(i >= 0 ? nom(i) + ' met la partie en pause' : nom(o) + ' relance la partie', ''), mot: (t, o) => { const m = motPropre(t); if (!m) return; this.mots.push([o, m]); if (this.mots.length > 40) this.mots.shift(); if (o !== N.slot) { Snd.play('parchemin'); UI.toast(nom(o) + ' : ' + m, 'good', null, () => UI.ecrire()); } if (this.fil) this.fil(); }, photo: () => this.photo(N),
    }); return N;
  },
  photo(N) { // la partie vient d'être remise à niveau : on garde la vue et la carte déjà explorée
    const A = G.net === N ? G.S : null, d = A ? null : this.dossier(), v = A ? A.vis : d && d.vis ? (() => { const a = new Uint8Array(N.S.n * N.S.n); try { unrle(d.vis, a); } catch (e) { /* carte illisible : on repart de rien */ } return a; })() : null, S = N.S; if (v && v.length === S.vis.length) for (let i = 0; i < v.length; i++) if (v[i] && !S.vis[i]) S.vis[i] = 1;
    S.updateVis(); for (const b of S.blds.values()) if (S.vis[Math.floor(b.z) * S.n + Math.floor(b.x)]) b.seen = 1; const cam = A ? { ...G.R.view } : undefined, grp = A ? UI.grp : undefined, sel = A ? [...UI.sel] : []; if (!$('talk').hidden) UI.hang(); G.net = N; clearInterval(this.att); G.begin(S, { cam, grp, quest: -1 }); if (sel.length) UI.setSel(sel.filter((i) => S.get(i))); $('load').hidden = true;
  },
  /* ---------- retour après fermeture ou coupure ---------- */
  async retour(d) {
    if (!this.ok || this.occupe) return; this.occupe = true; const code = d.go.id.split('-')[0]; try { await this.entre(code); } catch (e) { this.occupe = false; return this.dit('Impossible de rejoindre la partie. Réessaie dans un instant.'); } this.occupe = false; this.vue = 'retour'; this.go = d.go; this.jouee = d.go.id; this.mots = [];
    const N = this.reseau(d.go), t0 = Date.now(); let pose = false; const fin = () => { clearInterval(this.att); $('modal').hidden = true; }; UI.modal('<h2>Retour dans la partie</h2><p>Recherche des autres joueurs…</p><button class="btn" data-n>Annuler</button>', () => {}).querySelector('[data-n]').onclick = () => { fin(); this.sort(); };
    clearInterval(this.att); this.att = setInterval(() => {
      N.avance(0); if (N.etat === 'jeu') return fin(); if (N.za && !pose) { const p = $('modal').querySelector('p'); if (p) p.textContent = 'Réception de la partie, ' + Math.round((N.za.r / N.za.L.length) * 100) + ' %'; }
      if (!pose && Date.now() - t0 > 9000 && !N.vusPairs.some((q) => q && q.p.st !== 'perdu')) { pose = true; const b = UI.modal('<h2>Retour dans la partie</h2><p>Aucun autre joueur n’est dans la partie en ce moment.' + (d.photo ? ' Tu peux la rouvrir telle que tu l’as laissée : l’ordinateur garde les autres peuples jusqu’à leur retour.' : '') + '</p>' + (d.photo ? '<button class="btn go" data-y>Rouvrir la partie</button>' : '') + '<button class="btn" data-n>Annuler</button>', () => {}); b.querySelector('[data-n]').onclick = () => { fin(); this.sort(); }; if (d.photo) b.querySelector('[data-y]').onclick = () => { fin(); decomprime(d.photo).then((s) => { const q = JSON.parse(s); if (!sain(q)) throw new Error('photo'); this.vue = ''; N.reprend(q); this.photo(N); }).catch(() => { this.sort(); this.dit('Cette partie n’a pas pu être rouverte.'); }); }; }
    }, 90);
  },
  conserve(sortie) { // photo gardée sur l'appareil, au cas où tout le monde partirait
    const N = G.net; if (!N || N.etat !== 'jeu' || N.pas4 || N.S.over !== null) return; const S = N.S, vis = rle(S.vis), go = N.go; comprime(JSON.stringify(N.photo())).then((photo) => { if (G.net === N || (sortie && !G.net)) G.store('ligne', { go, t: Date.now(), photo, vis }); }, () => {});
  },
  fond() { // page cachée : l'affichage s'arrête, la partie continue tant que l'appareil le permet
    const N = G.net; if (!N) return; const t = Date.now(), dt = (t - (this.fT || t)) / 1000; this.fT = t; if (!document.hidden) return; N.avance(dt, 60); if (G.S) G.S.ev.length = 0;
  },
  quitte(salon) {
    const N = G.net; if (!N) return; const fini = N.S.over !== null; if (fini) G.store('ligne', null); else this.conserve(true); G.net = null; G.S = null; UI.close(); $('att').hidden = true; if (!$('talk').hidden) UI.hang();
    if (salon) { this.hote = N.slot === 0; this.pret = this.hote; this.pl = null; this.depuis = Date.now(); this.der = ''; G.menu(); return this.salon(); }
    const c = this.canal; this.canal = null; N.quitte(); const t0 = Date.now(), k = setInterval(() => { const ok = N.adieu(); if (Date.now() - t0 > (ok ? 2600 : 6000)) { clearInterval(k); this.depart = null; c.ferme(); } }, 80); this.depart = { c, k }; G.menu();
  },
  ailleurs() { const N = G.net; if (!N) return; N.parti = true; G.net = null; G.S = null; this.canal.ferme(); this.canal = null; G.menu(); $('att').hidden = true; UI.modal('<h2>Partie ouverte ailleurs</h2><p>Tu joues cette partie dans une autre fenêtre ou sur un autre onglet de cet appareil.</p><button class="btn go">Compris</button>', () => UI.close()).querySelector('button').onclick = () => UI.close(); },
  bandeau() { // ce qui retient la partie, en haut de l'écran
    const N = G.net, e = $('att'); if (!N) { e.hidden = true; return; } const t = Date.now(); if (!N.bloque && N.etat === 'jeu') this.libreT = t; const long = t - (this.libreT || t) > 900, x = N.double ? ['Partie ouverte dans une autre fenêtre', ''] : !N.canal.joint() ? ['Connexion perdue, nouvel essai…', ''] : N.etat !== 'jeu' ? ['Remise à niveau…', ''] : N.pause >= 0 ? ['Pause demandée par ' + N.nom(N.pause), 'Reprendre'] : long && N.S.over === null ? [N.attend >= 0 ? 'En attente ' + deNom(N.nom(N.attend)) : 'En attente des autres joueurs…', ''] : null, h = x ? x.join('|') : '';
    if (h === this.bH && e.hidden === !x) return; this.bH = h; e.hidden = !x; if (x) { e.firstElementChild.textContent = x[0]; e.lastElementChild.hidden = !x[1]; e.lastElementChild.textContent = x[1]; }
  },
};
const copie = (o) => JSON.parse(JSON.stringify(o));
/* réglages reçus : seules les valeurs que nous connaissons passent */
function reglesSaines(c) {
  const dans = (T, v, d) => (typeof v === 'string' && Object.hasOwn(T, v) ? v : d), r = {}; for (const k in REGLES) if (c.r && REGLES[k].o.some((q) => q[0] === c.r[k])) r[k] = c.r[k]; const vic = [...new Set(Array.isArray(c.vic) ? c.vic.filter((v) => typeof v === 'string' && Object.hasOwn(VICTOIRES, v)) : [])]; const eq = dans(EQUIPES, c.eq, 'chacun'), ia = Number.isInteger(c.ia) ? clamp(c.ia, 0, 6) : 1;
  return { map: dans(MAPS, c.map, 'vallee'), size: tailleMin(dans(MAPS, c.map, 'vallee'), dans(SIZES, c.size, 'petite')), diff: dans(DIFF, c.diff, 'normal'), era: Number.isInteger(c.era) && ERAS[c.era] ? c.era : 0, ia: eq === 'ensemble' ? Math.max(1, ia) : ia, eq, vit: VITESSES.some((q) => q[0] === c.vit) ? c.vit : 1, vic: vic.length ? vic : VIC_DEF.slice(), r };
}
function ouvertureSaine(g) { // ouverture de partie reçue de l'hôte ; null si quelque chose cloche
  if (!g || typeof g !== 'object' || typeof g.id !== 'string' || !/^[a-z0-9]{4,12}-[a-z0-9]{3,8}$/.test(g.id) || !Array.isArray(g.j) || !g.o || typeof g.o !== 'object') return null; const j = g.j.slice(0, 8).map((q) => ({ pid: q && q.pid, nom: nomPropre(q && q.nom) || 'Joueur' })); if (j.length < 2 || j.some((q) => typeof q.pid !== 'string' || !/^[a-z0-9]{10}$/.test(q.pid)) || new Set(j.map((q) => q.pid)).size !== j.length) return null;
  const o = g.o, F = o.factions, size = Object.keys(SIZES).find((k) => SIZES[k].n === o.n), c = reglesSaines({ ...o, size, vit: g.vit, ia: 1 }); if (!size || c.map !== o.map || c.diff !== o.diff || c.era !== o.era || !Array.isArray(F) || F.length < j.length || F.length > joueursMax(o.map, size) || F.some((f) => !PEUPLES.includes(f) || horsCarte(o.map, f)) || F.some((f, i) => i >= j.length && F.indexOf(f) < i) || !Number.isInteger(o.seed) || !Array.isArray(o.cols) || o.cols.length !== 8 || o.cols.slice().sort().join('') !== '01234567') return null;
  return { id: g.id, vit: c.vit, j, o: { n: o.n, map: o.map, seed: o.seed, diff: c.diff, era: c.era, factions: F.slice(), vic: c.vic, r: c.r, cols: o.cols.slice(), eq: c.eq, hum: j.map((_, i) => i), noms: j.map((q) => q.nom), v: 44 } };
}
