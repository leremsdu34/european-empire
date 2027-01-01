/* European Empire — partie en ligne. Chaque appareil calcule toute la partie ; seuls les ordres voyagent.
   Un des joueurs, l'hôte, range les ordres de tous dans des tours de quatre pas (200 ms) et les diffuse ; chacun exécute les mêmes tours, donc la même partie.
   Rien n'est garanti par le canal : chaque appareil publie un état complet et court (dernier reçu, ordres pas encore rangés), répété jusqu'à confirmation.
   L'hôte s'en va : le joueur le plus avancé prend sa place. Un joueur s'absente : l'ordinateur garde son peuple, puis le lui rend.
   Ce fichier ne touche ni à l'écran ni au salon : voir salon.js. */
'use strict';
const TOUR = 4, EMPREINTE = 25; // pas par tour ; tours entre deux vérifications
const RES_T = { frais: 4000, hote: 6000, elu: 900, absent: 20000, charge: 75000, bat: 900, souffle: 55 }; // délais en millisecondes
const octets = (o) => { const t = typeof o === 'string' ? o : JSON.stringify(o); let n = t.length; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); if (c > 127) n += c > 2047 ? 2 : 1; } return n; };
/* listes de numéros : écarts successifs, un signe par écart le plus souvent, pour que l'ordre donné à 400 unités tienne dans un message */
const SIGNES = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%()*+-./:;=?@[]^_{|}~', BASE = SIGNES.length >> 1; // les BASE derniers signes annoncent une suite
const serreIds = (a) => 'i' + a.slice().sort((x, y) => x - y).map((v, i, t) => { let d = i ? v - t[i - 1] : v, s = SIGNES[d % BASE]; while ((d = Math.floor(d / BASE)) > 0) s = SIGNES[BASE + (d % BASE)] + s; return s; }).join('');
const ouvreIds = (t) => { const r = []; let v = 0, d = 0; for (let i = 1; i < t.length && r.length < 600; i++) { const k = SIGNES.indexOf(t[i]); if (k < 0) break; if (k >= BASE) { d = d * BASE + k - BASE; continue; } v += d * BASE + k; d = 0; r.push(v); } return r; };
const emballe = (a) => a.map((v) => (Array.isArray(v) && v.length && v.every(Number.isInteger) ? { i: serreIds(v) } : v && typeof v === 'object' && !Array.isArray(v) && typeof v.x === 'number' ? { ...v, x: Math.round(v.x * 100) / 100, z: Math.round(v.z * 100) / 100 } : v));
const deballe = (a) => a.map((v) => (v && typeof v === 'object' && typeof v.i === 'string' && v.i[0] === 'i' ? ouvreIds(v.i) : v));
async function comprime(t) { // texte -> base 64, compressé quand l'appareil sait le faire
  if (typeof CompressionStream === 'undefined') return 'n' + btoa(unescape(encodeURIComponent(t))); const b = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return 'd' + btoa(s);
}
async function decomprime(t) {
  const s = atob(t.slice(1)); if (t[0] === 'n') return decodeURIComponent(escape(s)); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}

class Reseau {
  /* canal : { publier(objet), pairs() -> [{ p, vu, moi }], joint() } ; go : ouverture commune de la partie ; prises : ce que l'écran veut savoir */
  constructor(canal, moi, go, prises = {}, horloge = () => Date.now()) {
    this.canal = canal; this.moi = moi; this.go = go; this.prises = prises; this.now = horloge; this.slot = go.j.findIndex((q) => q.pid === moi.pid);
    this.S = null; this.T = 0; this.pas4 = 0; this.recu = 0; this.log = new Map(); this.vus = go.j.map(() => 0); this.pris = go.j.map(() => 0); this.abs = go.j.map(() => 0); this.pause = -1;
    this.vusPairs = []; this.ep = -1; this.b = 0; this.hote = -1; this.etat = 'perdu'; this.file = []; this.seq = 0; this.pend = []; this.acc = 0; this.emp = new Map(); this.empH = null; this.attente = {}; this.attend = -1; this.ecarts = 0; this.parti = false; this.z = null; this.za = null; this.bat = 0; this.sale = true; this.dern = -1e9; this.vuH = this.now();
  }
  get estHote() { return this.hote === this.slot; }
  nom(i) { return this.go.j[i] ? this.go.j[i].nom : ''; }
  /* ---------- début et chargement ---------- */
  prepare() { this.ep = 0; this.hote = 0; this.etat = 'charge'; this.publie(true); } // à annoncer un peu avant un long calcul, qui fige l'appareil
  reprend(d) { this.charge(d); this.ep = (d.ep || 0) + 1; this.b = this.recu; this.hote = this.slot; this.publie(true); } // plus personne dans la partie : on repart de la dernière photo gardée ici
  photo() { return { S: figer(this.S), T: this.T, vus: this.vus, abs: this.abs, pause: this.pause, ep: this.ep }; }
  commence(S) { this.S = S; this.etat = 'jeu'; this.vuH = this.now(); this.publie(true); }
  charge(d) { // photo reçue de l'hôte
    d.S.o = { ...JSON.parse(JSON.stringify(this.go.o)), ecoMin: +d.S.o.ecoMin || 0 }; this.S = degeler(d.S, this.slot); this.T = this.recu = d.T; this.pas4 = 0; this.vus = d.vus; this.pris = d.vus.slice(); this.abs = d.abs; this.pause = d.pause; this.log.clear(); this.emp.clear(); this.acc = 0; this.pend = [];
    this.seq = Math.max(this.seq, this.vus[this.slot]); this.file = this.file.filter((q) => q[0] > this.vus[this.slot]); this.etat = 'jeu'; this.za = null; this.vuH = this.now(); this.publie(true);
  }
  /* ---------- ordres ---------- */
  ordre(nom, a) { if (this.parti || this.slot < 0) return; const c = [++this.seq, nom, ...emballe(a)]; if (octets(c) > 1100) return; this.file.push(c); this.sale = true; }
  executer([o, , nom, ...a]) {
    const S = this.S, dit = (k, v) => this.prises[k] && this.prises[k](v, o);
    if (nom === 'ia' || nom === 'quitte') { const i = nom === 'ia' ? (o < 0 ? a[0] : -1) : o; if (!this.abs[i] && this.go.j[i]) { this.abs[i] = 1; S.confie(i, true); if (this.pause === i) this.pause = -1; dit(nom === 'ia' ? 'absent' : 'sorti', i); } return; }
    if (nom === 'retour') { const i = o < 0 ? a[0] : -1; if (this.abs[i]) { this.abs[i] = 0; S.confie(i, false); dit('revenu', i); } return; }
    if (o < 0 || !S.players[o] || this.abs[o]) return;
    if (nom === 'pause') { this.pause = this.pause >= 0 ? -1 : o; dit('pause', this.pause); return; } if (nom === 'mot' || nom === 'signal') { dit(nom, a); return; }
    if (S.over !== null || !S.players[o].alive || !Object.hasOwn(ORDRES, nom)) return; try { ORDRES[nom](S, o, ...deballe(a)); } catch (e) { this.faute = String(e); } // un ordre malformé échoue de la même façon partout
  }
  /* ---------- un pas de la partie ---------- */
  pas() { // renvoie faux s'il faut attendre
    if (this.pas4 === 0) { if (this.T >= this.recu) { if (!this.estHote || !this.peutClore()) return false; this.clore(); } for (const c of this.log.get(this.T) || []) this.executer(c); }
    if (this.pause < 0 && this.S.over === null) this.S.tick(); this.pas4 = (this.pas4 + 1) % TOUR;
    if (this.pas4 === 0) { this.T++; this.log.delete(this.T - 700); if (this.T % EMPREINTE === 0) { this.emp.set(this.T, empreinte(this.S)); this.emp.delete(this.T - EMPREINTE * 40); this.compare(); } this.sale = true; } return true;
  }
  /* avance d'un temps réel dt ; renvoie le nombre de pas faits. budget : temps de calcul permis, en millisecondes */
  avance(dt, budget = 14) {
    this.lit(); let n = 0; this.bloque = false; if (this.etat === 'jeu' && this.S) {
      const reste = this.recu - this.T, k = this.estHote && reste <= 1 ? 1 : reste > 25 ? 40 : reste > 8 ? 4 : reste > 4 ? 1.6 : reste > 2 ? 1.12 : reste < 1 && !this.estHote ? 0.92 : 1, t0 = this.now(); this.acc += Math.min(dt, 0.25) * k * (this.go.vit || 1);
      while (this.acc >= TICK) { if (!this.pas()) { this.acc = TICK; this.bloque = true; break; } this.acc -= TICK; n++; if (this.now() - t0 > budget) { this.acc = Math.min(this.acc, TICK); break; } }
    } this.publie(); return n;
  }
  /* ---------- hôte ---------- */
  peutClore() { // attend ceux qui chargent, qui traînent ou qui viennent de décrocher ; au bout du délai, l'ordinateur prend leur place
    const t = this.now(); let qui = -1; if (this.cache && this.vusPairs.some((q) => q && q.p.st === 'jeu' && t - q.vu < RES_T.frais)) return false; if (!this.canal.joint() && this.go.j.some((q, i) => i !== this.slot && !this.abs[i])) { for (let i = 0; i < this.go.j.length; i++) if (i !== this.slot && !this.abs[i] && this.S.players[i].alive && !this.attente[i]) this.attente[i] = { t, s: 0 }; }
    for (let i = 0; i < this.go.j.length; i++) {
      if (i === this.slot || this.abs[i] || !this.S.players[i].alive) { delete this.attente[i]; continue; } const q = this.pair(i), frais = q && t - q.vu < RES_T.frais, p = q && q.p, bien = frais && p.st === 'jeu' && this.recu - p.s < 14, A = this.attente[i];
      if (bien || (q && p.st === 'jeu' && !A && t - q.vu < RES_T.frais)) { if (this.recu - p.s < 14) { delete this.attente[i]; continue; } }
      if (!A) { this.attente[i] = { t, s: p ? p.s : 0 }; qui = i; continue; } if (frais && p.st === 'jeu' && p.s > A.s) { A.t = t; A.s = p.s; } // il rattrape son retard
      if (t - A.t > (p && p.st !== 'jeu' && t - q.vu < RES_T.charge ? RES_T.charge : RES_T.absent)) { this.pend.unshift([-1, 0, 'ia', i]); delete this.attente[i]; continue; } qui = i;
    }
    if (qui !== this.attend) { this.attend = qui; this.sale = true; } return qui < 0 || this.pend.some((c) => c[2] === 'ia');
  }
  clore() { // range les ordres reçus dans le tour suivant, sans dépasser ce que le canal porte
    for (const c of this.file) if (c[0] > this.pris[this.slot]) { this.pris[this.slot] = c[0]; this.pend.push([this.slot, ...c]); }
    const d = this.debut(), L = []; let n = 0; for (const [t, c] of this.log) if (t >= d && c.length) n += octets(c) + 8;
    while (this.pend.length) { const k = octets(this.pend[0]) + 1; if (this.pend[0][2] !== 'ia' && n + k > 1500 && (n > 0 || L.length)) break; n += k; L.push(this.pend.shift()); } this.log.set(this.recu, L); this.range(L); this.recu++; this.sale = true;
  }
  range(L) { for (const c of L) if (c[0] >= 0) this.vus[c[0]] = Math.max(this.vus[c[0]] || 0, c[1]); const m = this.vus[this.slot]; if (this.file.length && this.file[0][0] <= m) this.file = this.file.filter((q) => q[0] > m); }
  debut() { let d = this.recu; for (let i = 0; i < this.go.j.length; i++) { if (i === this.slot) continue; const q = this.pair(i); if (this.z && this.z.pour === i) { d = Math.min(d, this.z.T); continue; } if (!q || q.p.st === 'perdu' || this.abs[i] && this.now() - q.vu > RES_T.frais) continue; if (this.recu - q.p.k < 400) d = Math.min(d, q.p.k); } return Math.max(0, d); }
  transfert() { // photo de la partie, en morceaux, pour un joueur qui revient ou dont le calcul a divergé
    const Z = this.z, t = this.now(); if (Z) { const q = this.pair(Z.pour); if (!q || t - q.vu > RES_T.charge || (q.p.st === 'jeu' && q.p.k >= Z.T && t - Z.t > 400) || (q.p.st === 'perdu' && t - Z.t > 60000)) this.z = null; else if (q.p.za && q.p.za[0] === Z.id) Z.ok = q.p.za[1]; return; }
    if (this.pas4 !== 0 || !this.S || this.etat !== 'jeu') return; for (let i = 0; i < this.go.j.length; i++) { const q = i !== this.slot && this.pair(i); if (!q || q.p.st !== 'perdu' || t - q.vu > RES_T.frais) continue; const N = (this.z = { pour: i, T: this.T, id: (Math.random() * 1e6) | 0, t, ok: '', L: null, i: 0 }); comprime(JSON.stringify(this.photo())).then((s) => { N.L = s.match(/.{1,1900}/gs); N.t = this.now(); this.sale = true; }, () => { this.z = null; }); return; }
  }
  morceau() { const Z = this.z; if (!Z || !Z.L) return; for (let k = 0; k < Z.L.length; k++) { const i = Z.i++ % Z.L.length; if (Z.ok[i] !== '1') return { p: Z.pour, id: Z.id, i, n: Z.L.length, d: Z.L[i] }; } }
  /* ---------- écoute ---------- */
  pair(i) { return this.vusPairs[i]; }
  lit() {
    const t = this.now(), P = (this.vusPairs = []); let H = null; for (const q of this.canal.pairs()) { const p = q.p; if (q.moi || !p || p.g !== this.go.id || !Number.isInteger(p.s) || !Number.isInteger(p.k)) continue; const i = this.go.j.findIndex((x) => x.pid === p.pid); if (i < 0) continue; if (i === this.slot) { if (p.nt > this.moi.nt) this.double = true; continue; } if (P[i] && P[i].p.nt > p.nt) continue; P[i] = { p, vu: q.vu, peer: q.peer }; }
    for (let i = 0; i < P.length; i++) { const h = P[i] && P[i].p.H; if (h && Number.isInteger(h.e) && (!H || h.e > H.h.e)) H = { i, h, vu: P[i].vu }; }
    if (H && (H.h.e > this.ep || (H.h.e === this.ep && H.i < this.hote && this.estHote) || (H.h.e === this.ep && !this.estHote))) this.suit(H);
    if (this.estHote && this.etat === 'jeu' && !this.parti) { // ordres des autres
      for (let i = 0; i < P.length; i++) { const p = P[i] && P[i].p; if (!p || !Array.isArray(p.q) || p.st !== 'jeu') continue; for (const c of p.q) if (Array.isArray(c) && Number.isInteger(c[0]) && c[0] > this.pris[i] && typeof c[1] === 'string') { this.pris[i] = c[0]; this.pend.push([i, ...c]); } if (this.abs[i] && t - P[i].vu < RES_T.frais && this.recu - p.s < 10 && !p.fin && !this.pend.some((c) => c[2] === 'retour' && c[3] === i)) this.pend.push([-1, 0, 'retour', i]); }
      this.transfert();
    } else this.succede(t, P);
  }
  suit({ i, h, vu }) { // les tours rangés par l'hôte
    if (h.e > this.ep || i !== this.hote) { const avant = this.estHote; if (Number.isInteger(h.b) && this.recu > h.b) { if (this.T + (this.pas4 ? 1 : 0) <= h.b) { for (let t = h.b; t < this.recu; t++) this.log.delete(t); this.recu = h.b; } else this.etat = this.S ? 'perdu' : this.etat; } this.ep = h.e; this.hote = i; this.b = h.b; this.pend = []; this.z = null; this.attente = {}; this.elu = 0; this.sale = true; if (avant && this.prises.hote) this.prises.hote(i); }
    this.vuH = h.bye ? Math.min(this.vuH, vu - RES_T.hote) : vu; this.attend = Number.isInteger(h.w) ? h.w : -1;
    if (this.etat === 'jeu' && Number.isInteger(h.n) && h.n > this.recu) { if (!(h.d <= this.recu)) { this.etat = 'perdu'; this.sale = true; } else { const C = new Map(Array.isArray(h.c) ? h.c : []); for (let t = this.recu; t < h.n; t++) { const L = C.get(t) || []; this.log.set(t, L); this.range(L); } this.recu = h.n; this.sale = true; } }
    if (Array.isArray(h.h)) { this.empH = h.h; this.compare(); } const z = h.z; if (z && z.p === this.slot && this.etat === 'perdu') this.recoit(z);
  }
  compare() { const h = this.empH; if (this.estHote || !h || this.etat !== 'jeu') return; const m = this.emp.get(h[0]); if (m !== undefined && m !== h[1]) { this.ecarts++; this.empH = null; this.etat = 'perdu'; this.sale = true; if (this.prises.ecart) this.prises.ecart(h[0]); } }
  recoit(z) { let A = this.za; if (!A || A.id !== z.id) { if (!Number.isInteger(z.n) || z.n < 1 || z.n > 400) return; A = this.za = { id: z.id, L: Array(z.n).fill(null), r: 0 }; } if (A.L[z.i] === null && typeof z.d === 'string') { A.L[z.i] = z.d; A.r++; this.sale = true; if (A.r === A.L.length) { this.etat = 'charge'; this.publie(true); decomprime(A.L.join('')).then((s) => setTimeout(() => { try { const q = JSON.parse(s); if (typeof sain === 'function' && !sain(q)) throw new Error('photo refusée'); this.charge(q); if (this.prises.photo) this.prises.photo(); } catch (e) { this.faute = String(e); this.etat = 'perdu'; this.za = null; } }, this.attenteCharge ?? 120), () => { this.etat = 'perdu'; this.za = null; }); } } }
  succede(t, P) { // l'hôte ne répond plus : le plus avancé des présents, puis le plus petit numéro, prend la suite
    if (this.etat !== 'jeu' || this.parti || !this.canal.joint() || t - this.vuH < RES_T.hote) { this.elu = 0; return; } const h = P[this.hote]; if (h && h.p.st === 'charge' && t - h.vu < RES_T.charge) return;
    for (let i = 0; i < P.length; i++) { const q = P[i]; if (!q || i === this.hote || q.p.st !== 'jeu' || q.p.fin || t - q.vu > RES_T.frais) continue; if (q.p.k > this.recu || (q.p.k === this.recu && i < this.slot)) { this.elu = 0; return; } }
    if (!this.elu) { this.elu = t; return; } if (t - this.elu < RES_T.elu) return; this.ep++; this.b = this.recu; this.hote = this.slot; this.pris = this.vus.slice(); this.pend = []; this.attente = {}; this.z = null; this.elu = 0; this.sale = true; if (this.prises.hote) this.prises.hote(this.slot);
  }
  /* ---------- publication ---------- */
  publie(vite) {
    const t = this.now(), z = this.estHote && this.z && this.z.L; if (!vite && t - this.dern < RES_T.souffle) return; if (!vite && !this.sale && !z && t - this.dern < RES_T.bat) return; this.dern = t; this.sale = false; const q = []; let n = 0; for (const c of this.file) { n += octets(c) + 1; if (n > 1200) break; q.push(c); }
    const o = { g: this.go.id, pid: this.moi.pid, nt: this.moi.nt, nom: this.moi.nom, st: this.etat, s: this.T, k: this.recu, q, x: ++this.bat % 1000, za: this.za ? [this.za.id, this.za.L.map((v) => (v === null ? 0 : 1)).join('')] : null, fin: this.parti ? 1 : null, H: null, go: null };
    if (this.estHote) { const d = this.debut(), c = []; for (let k = d; k < this.recu; k++) { const L = this.log.get(k); if (L && L.length) c.push([k, L]); } const e = [...this.emp].pop(); o.go = this.go; o.H = { e: this.ep, b: this.b, d, n: this.recu, c, h: e || null, w: this.attend, bye: this.cache ? 1 : 0 }; const m = this.morceau(); if (m && octets(o) + octets(m) < 3950) o.H.z = m; }
    this.canal.publier(o);
  }
  quitte() { this.ordre('quitte', []); this.parti = this.cache = true; this.publie(true); } // l'ordinateur prend la suite ; continuer à appeler adieu() quelques secondes, le temps que le message parte et qu'un autre devienne l'hôte
  adieu() { this.lit(); this.publie(); return !this.file.length; }
}
