const RELAIS = 'wss://european-empire.leremsdu34.workers.dev';
/* European Empire — site autonome : le jeu en ligne sans Claude.
   Offre au salon (salon.js) la même « salle » que Claude, portée par notre relais (dossier serveur du dépôt).
   Une partie n'est visible que des personnes qui ont son lien ou son code : pas de liste publique.
   Aucune connexion tant qu'on n'a pas créé ou rejoint une partie. */
'use strict';
class SalleRelais {
  constructor(nom) {
    this.nom = nom; this.etat = {}; this.envoye = {}; this.vus = new Map(); this.fP = new Set(); this.fC = new Set(); this.id = ''; this.dernier = 0; this.essai = 0; this.lie = false; this.fini = false; this.maj = Date.now();
    this.jeton = Array.from(crypto.getRandomValues(new Uint8Array(20)), (v) => (v % 36).toString(36)).join('');
    this.veille = setInterval(() => this.surveille(), 2500); this.vite = () => { if (!document.hidden) { if (!this.ws) this.ouvre(); else this.surveille(); } }; addEventListener('online', this.vite); document.addEventListener('visibilitychange', this.vite); this.ouvre();
  }
  ouvre() {
    if (this.fini || this.ws) return; clearTimeout(this.re); const ws = (this.ws = new WebSocket(RELAIS + '/salle/' + this.nom + '?j=' + this.jeton)); this.dernier = Date.now(); this.sonde = 0;
    ws.onmessage = (e) => { if (this.ws !== ws) return; this.dernier = Date.now(); if (e.data !== 'pong') this.recoit(JSON.parse(e.data)); };
    ws.onclose = (e) => { if (this.ws === ws) this.tombe(e.code); }; ws.onerror = () => {};
  }
  tombe(code) { const ws = this.ws; this.ws = null; if (ws) { ws.onclose = ws.onmessage = null; try { ws.close(); } catch (_) { /* déjà fermé */ } } this.lien(false); if (this.fini) return; clearTimeout(this.re); this.re = setTimeout(() => this.ouvre(), code === 4008 ? 5000 : Math.min(5000, 400 * 2 ** this.essai++) * (0.7 + Math.random() * 0.6)); }
  surveille() { // un « ping » resté sans réponse, ou une ouverture qui n'aboutit pas : le lien est mort
    if (!this.ws) return; const t = Date.now(); if (this.ws.readyState !== 1) { if (t - this.dernier > 9000) this.tombe(); return; } if (this.sonde && this.dernier < this.sonde) { if (t - this.sonde > 4500) this.tombe(); return; } if (t - this.dernier > 4000) { this.sonde = t; this.ws.send('ping'); }
  }
  lien(v) { if (this.lie === v) return; this.lie = v; for (const f of this.fC) f(v); }
  recoit(m) {
    const t = Date.now();
    if (m.k === 'tous') { this.id = m.moi; this.essai = 0; this.vus = new Map(m.L.map(([p, d]) => [p, { d, t }])); this.envoie(true); this.lien(true); }
    else if (m.k === 'encore') return this.envoie(true);
    else if (m.k === 'part') this.vus.delete(m.p);
    else { const a = m.k === 'plus' ? { ...(this.vus.get(m.p) || {}).d, ...m.d } : m.d; for (const c in a) if (a[c] === null) delete a[c]; this.vus.set(m.p, { d: a, t }); }
    this.dit();
  }
  envoie(tout) { // seulement ce qui a changé depuis le dernier envoi
    clearTimeout(this.att); this.att = 0; if (!this.ws || this.ws.readyState !== 1 || !this.id) return; const d = {}, E = this.etat; if (tout) this.envoye = {};
    for (const c in E) { const s = JSON.stringify(E[c]); if (s !== this.envoye[c]) { d[c] = E[c]; this.envoye[c] = s; } } for (const c in this.envoye) if (!(c in E)) { d[c] = null; delete this.envoye[c]; }
    this.parti = Date.now(); if (tout || Object.keys(d).length) this.ws.send(JSON.stringify({ k: tout ? 'plein' : 'plus', d }));
  }
  dit() { this.photo = null; if (this.pr) return; this.pr = setTimeout(() => { this.pr = 0; for (const f of this.fP) f({ peers: this.peers() }); }, 16); }
  /* ---------- ce que le salon attend d'une salle ---------- */
  async presence(p) { if (this.fini) return; const n = { ...this.etat }; for (const c in p) if (p[c] === null || p[c] === undefined) delete n[c]; else n[c] = p[c]; this.etat = n; this.maj = Date.now(); this.dit(); if (!this.att) this.att = setTimeout(() => this.envoie(), Math.max(0, 90 - (Date.now() - (this.parti || 0)))); }
  peers() { return this.photo || (this.photo = [{ peer: this.id || 'moi', isMe: true, sameTab: true, kind: 'viewer', presence: this.etat, updatedAt: this.maj }, ...Array.from(this.vus, ([peer, q]) => ({ peer, isMe: false, sameTab: false, kind: 'viewer', presence: q.d, updatedAt: q.t }))]); }
  onPeers(f) { this.fP.add(f); return () => this.fP.delete(f); }
  onConnection(f) { this.fC.add(f); return () => this.fC.delete(f); }
  connected() { return this.lie; }
  async leave() { if (this.fini) return; this.envoie(); this.fini = true; clearInterval(this.veille); clearTimeout(this.re); clearTimeout(this.att); removeEventListener('online', this.vite); document.removeEventListener('visibilitychange', this.vite); this.tombe(1000); }
  prete(ms) { return this.lie ? Promise.resolve() : new Promise((ok, non) => { const f = (v) => { if (v) { clearTimeout(k); this.fC.delete(f); ok(); } }, k = setTimeout(() => { this.fC.delete(f); non(Object.assign(new Error('relais injoignable'), { code: 'timeout' })); }, ms); this.fC.add(f); }); }
}

if (RELAIS) {
  /* la salle commune de Claude n'existe pas ici : elle sert seulement à ouvrir la salle d'une partie */
  let salle = null; const fC = new Set();
  const commune = {
    peers: () => [], presence: async () => {}, onPeers: () => () => {}, onConnection: (f) => { fC.add(f); return () => fC.delete(f); }, connected: () => (salle && !salle.fini ? salle.connected() : navigator.onLine !== false),
    async join(nom) { const s = new SalleRelais(nom); s.onConnection((v) => { for (const f of fC) f(v); }); try { await s.prete(9000); } catch (e) { s.leave(); throw e; } salle = s; return s; },
  };
  addEventListener('online', () => LIGNE.maj()); addEventListener('offline', () => LIGNE.maj());
  window.claude = { use: async (n) => (n === 'room' ? commune : null) };

  const lien = (code) => location.origin + location.pathname + '?partie=' + code, codePropre = (t) => { const s = String(t || ''), m = /[?&]partie=([a-z0-9]+)/i.exec(s); return (m ? m[1] : s.replace(/[^a-z0-9]/gi, '')).toLowerCase(); };
  let invite = ''; { const u = new URLSearchParams(location.search).get('partie'); if (u) { const c = codePropre(u); if (CODE.test(c)) invite = c; history.replaceState(null, '', location.pathname); } }

  LIGNE.ouvre = function () {
    this.vue = 'liste'; const m = $('menu'), d = this.dossier(); m.className = 'scr set lig'; m.hidden = false; m.scrollTop = 0;
    m.innerHTML = '<div class="wrap"><h2>Jouer en ligne</h2><label class="nom"><span>Ton nom de joueur</span><input id="l-nom" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Par exemple : Camille"></label><p class="sm" id="l-etat" role="status"></p>' + (d ? '<button class="btn" id="l-ret">Revenir dans ma partie en cours</button>' : '')
      + '<h3>Créer une partie</h3><p class="sm">Tu recevras un lien et un code à envoyer à tes amis. Personne d’autre ne verra ta partie.</p><button class="btn go" id="l-cree">Créer une partie</button><h3>Rejoindre un ami</h3><label class="nom"><span>Code ou lien reçu</span><input id="l-code" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Par exemple : k7m2qx"></label><button class="btn" id="l-rej">Rejoindre</button><div id="l-par" hidden></div><p class="sm">Téléphone, tablette et ordinateur jouent ensemble. Il faut Internet pendant toute la partie.</p><div class="foot"><button class="btn" id="l-non">Retour</button></div></div>';
    const e = $('l-nom'), c = $('l-code'), va = () => { const q = codePropre(c.value); if (!CODE.test(q)) { this.dit('Ce code n’est pas complet. Vérifie-le avec ton ami.'); return; } this.rejoint(q); }; e.value = this.moi.nom; e.oninput = () => { this.moi.nom = nomPropre(e.value); this.garde(); this.maj(); }; c.value = invite; m.onclick = null;
    c.onkeydown = (ev) => { if (ev.key === 'Enter') va(); }; $('l-rej').onclick = va; $('l-non').onclick = () => { this.vue = ''; G.home(); }; $('l-cree').onclick = () => this.cree(); if (d) $('l-ret').onclick = () => this.retour(d); if (invite && this.moi.nom.length < 2) this.avis = 'Choisis ton nom, puis touche Rejoindre.'; invite = ''; this.maj(); this.avis = '';
  };
  const salon = LIGNE.salon; LIGNE.salon = function () {
    salon.call(this); const b = document.createElement('div'), code = this.canal.code; b.innerHTML = '<p class="cod"><span>Code de la partie</span><b>' + code + '</b></p><button class="btn" id="l-inv">Envoyer le lien à un ami</button>'; $('menu').querySelector('claude-share').replaceWith(b);
    $('l-inv').onclick = async () => { const url = lien(code), text = 'Rejoins ma partie d’European Empire. Code : ' + code; if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'European Empire', text, url }); return; } catch (x) { if (x && x.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(url); this.dit('Lien copié. Colle-le dans un message à ton ami.'); } catch (_) { this.dit('Lien à envoyer : ' + url); } };
  };
  const maj = LIGNE.maj; LIGNE.maj = function () {
    const avis = this.avis; if (!avis && this.vue === 'salon' && this.canal && this.hote && commune.connected() && this.joueurs().length < 2) this.avis = 'En attente d’un ami. Envoie-lui le lien ou le code.'; else if (!avis && this.vue === 'liste') this.avis = navigator.onLine === false ? 'Pas de connexion Internet.' : 'Prêt à jouer.';
    maj.call(this); this.avis = avis; const r = $('l-rej'); if (this.vue === 'liste' && r) r.disabled = $('l-cree').disabled;
  };
  /* on arrive par le lien d'un ami : tout droit au salon */
  if (invite) { const menu = G.menu, c = invite; let fait = false; G.menu = function () { menu.call(this); if (fait) return; fait = true; setTimeout(async () => { for (let i = 0; i < 40 && LIGNE.ok !== true; i++) await new Promise((r) => setTimeout(r, 50)); LIGNE.ouvre(); if (LIGNE.moi.nom.length >= 2) LIGNE.rejoint(c); }, 0); }; }
}
