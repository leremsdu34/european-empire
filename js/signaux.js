/* European Empire — entre joueurs, en ligne : discuter et se montrer un endroit de la carte.
   Affichage seul : rien ici ne change la partie. Messages et signaux voyagent par reseau.js avec les ordres, et chacun décide chez lui s'il doit les voir (0 pour tous, 1 alliés, 2 un seul joueur).
   Parler à un joueur se fait dans la Diplomatie, devant son dirigeant, comme avec un pays de l'ordinateur. */
'use strict';
const SIGNAUX = { // couleur, texte, dessin
  att: ['#ff5a3c', 'Attaquer ici', '<path fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" d="M4 4l13 13M20 4 7 17M14 20l6-6M4 14l6 6"/>'],
  def: ['#5cb4ff', 'Défendre ici', '<path fill="currentColor" d="M12 2 4 5v6c0 5.500 3.400 9.300 8 11 4.600-1.700 8-5.500 8-11V5z"/>'],
  voir: ['#ffd05a', 'Regarder ici', '<path fill="none" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round" d="M2 12c2.500-4.500 6-7 10-7s7.500 2.500 10 7c-2.500 4.500-6 7-10 7s-7.500-2.500-10-7z"/><circle cx="12" cy="12" r="3.400" fill="currentColor"/>'],
  ral: ['#5fe08c', 'Rendez-vous ici', '<path fill="currentColor" d="M5 2h2.600v20H5zM9 3h11l-3.500 4L20 11H9z"/>'],
};

const svgS = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + SIGNAUX[k][2] + '</svg>';
const PHRASES = { jeu: ['Attaquons ensemble !', 'Besoin d’aide !', 'J’arrive', 'D’accord', 'Bien joué', 'Merci'], salon: ['Salut !', 'On joue alliés ?', 'Attends-moi', 'C’est bon pour moi'] };

Object.assign(LIGNE, {
  mes: [], seqM: 0, entendus: new Map(), cible: 2,
  videMots() { this.mots = []; this.mes = []; this.entendus = new Map(); this.cible = 2; },
  note(e) { this.mots.push(e); if (this.mots.length > 80) this.mots.shift(); if (this.fil) this.fil(); UI.nonLus(); },
  nouveaux() { return this.mots.filter((q) => !q.vu && q.pid !== this.moi.pid); }, // reçus, pas encore lus
  /* ---------- dans la partie ---------- */
  allies() { const N = G.net, S = G.S; return N && S ? N.go.j.map((_, i) => i).filter((i) => i !== N.slot && S.rel[N.slot][i] === 2) : []; },
  melange() { const N = G.net, a = this.allies().length; return !!N && a > 0 && a < N.go.j.length - 1; }, // des alliés et des rivaux parmi les joueurs : il faut choisir à qui l'on parle
  dest() { return this.melange() && !this.aTous ? 1 : 0; },
  pourMoi(o, d, a) { const N = G.net, S = N && N.S; return !!S && (o === N.slot || (d === 2 ? a === N.slot : d !== 1 || S.rel[o][N.slot] === 2)); },
  slotDe(pid) { return G.net ? G.net.go.j.findIndex((q) => q.pid === pid) : -1; },
  recoitMot([t, d, a], o) { // son dirigeant le dit s'il est devant toi, sinon une bulle mène à lui
    const N = G.net, m = typeof t === 'string' ? motPropre(t) : ''; if (!N || !m || !this.pourMoi(o, d, a)) return; const e = { pid: N.go.j[o].pid, nom: N.nom(o), hex: TEAM[o].hex, t: m, d: d === 1 || d === 2 ? d : 0, a }; this.note(e); if (o === N.slot) return; Snd.play('parchemin');
    if (!e.vu) UI.bulle(e, () => UI.versJoueur(o)); else if (UI.tk?.i === o && !UI.tk.m) UI.say(m);
  },
  recoitSignal([k, x, z, d], o) {
    const N = G.net; if (!N || typeof k !== 'string' || !Object.hasOwn(SIGNAUX, k) || !nombre(x) || !nombre(z) || !this.pourMoi(o, d)) return; const n = N.S.n, s = { k, o, x: clamp(x, 0.5, n - 0.5), z: clamp(z, 0.5, n - 0.5), t: performance.now(), nom: o === N.slot ? 'Toi' : N.nom(o) };
    const e = { pid: N.go.j[o].pid, nom: N.nom(o), hex: TEAM[o].hex, t: SIGNAUX[k][1], d: d === 1 ? 1 : 0, s, vu: 1 }; this.note(e); UI.poseSignal(s); if (o === N.slot) return; Snd.play(k === 'att' ? 'clairon' : 'cloche'); UI.bulle(e, () => G.look(s.x, s.z));
  },
  dire(t) { t = motPropre(t); if (!t) return; if (G.net) { const i = UI.tk ? UI.tk.i : -1, d = this.cibles(i).includes(this.cible) ? this.cible : 2; if (i >= 0) G.net.ordre('mot', d === 2 ? [t, 2, i] : [t, d]); } else if (this.vue === 'salon' && this.canal) { this.mes.push([++this.seqM, t]); if (this.mes.length > 4) this.mes.shift(); this.note({ pid: this.moi.pid, nom: this.moi.nom, hex: COULEURS[this.moi.col].hex, t, d: 0 }); this.maj(); } },
  cibles() { const N = G.net, n = N ? N.go.j.length : 0; return n < 3 ? [2] : this.melange() ? [2, 1, 0] : [2, 0]; }, // à lui, à mes alliés, à tous
  signale(k, x, z) { const N = G.net, t = performance.now(); if (!N || t - (this.sT || -1e4) < 600) return; this.sT = t; N.ordre('signal', [k, Math.round(x * 10) / 10, Math.round(z * 10) / 10, this.dest()]); },
  /* ---------- dans le salon : chacun publie ses derniers messages avec sa présence ---------- */
  ecoute(P) {
    for (const { p, moi } of P) {
      if (moi || !Array.isArray(p.mt) || typeof p.pid !== 'string' || p.pid === this.moi.pid) continue; let v = this.entendus.get(p.pid); if (!v || v.nt !== p.nt) this.entendus.set(p.pid, (v = { nt: p.nt, n: 0 }));
      for (const q of p.mt.slice(-4)) { if (!Array.isArray(q) || !Number.isInteger(q[0]) || q[0] <= v.n) continue; v.n = q[0]; const t = typeof q[1] === 'string' ? motPropre(q[1]) : '', j = (this.pl || []).find((x) => x.pid === p.pid); if (!t) continue; this.note({ pid: p.pid, nom: nomPropre(p.nom) || 'Joueur', hex: (COULEURS[j ? j.col : p.col] || COULEURS[0]).hex, t, d: 0 }); Snd.play('parchemin'); }
    }
  },
  boiteSalon() { const e = $('l-mots'); if (!e) return; UI.boiteMots(e, PHRASES.salon); e.addEventListener('click', (ev) => ev.stopPropagation()); },
});

Object.assign(UI, {
  sigs: [], sigDuree: 14, // signaux affichés, et secondes à l'écran
  /* ---------- discussion ---------- */
  boiteMots(e, phrases, o = {}) { // remplit e : fil, phrases toutes prêtes, saisie ; o.tri : messages à montrer, o.vide : texte sans message, o.suite : après chaque mise à jour
    e.innerHTML = '<div class="fil" role="log" aria-label="Messages"></div><div class="vite">' + phrases.map((t) => '<button type="button" data-v="' + t + '">' + t + '</button>').join('') + '</div><form class="ecr"><input maxlength="140" autocomplete="off" enterkeyhint="send" aria-label="Ton message" placeholder="Ton message"><button class="btn go">Envoyer</button></form>';
    const f = e.querySelector('.fil'), i = e.querySelector('input'), fil = (LIGNE.fil = () => {
      if (!f.isConnected || !f.offsetParent) { if (LIGNE.fil === fil) LIGNE.fil = null; return; } /* fermé, ou salon quitté */ const L = o.tri ? LIGNE.mots.filter(o.tri) : LIGNE.mots; for (const q of L) q.vu = 1; f.textContent = ''; if (!L.length) f.textContent = o.vide || 'Écris le premier message.';
      for (const q of L.slice(-30)) { const p = document.createElement('p'), n = document.createElement('b'), a = q.d === 1 ? ' (alliés) ' : q.d === 0 && o.tri && LIGNE.cibles().length > 1 ? ' (à tous) ' : ' '; n.textContent = q.pid === LIGNE.moi.pid ? 'Toi' : q.nom; n.style.borderColor = hexa(q.hex); p.append(n, a); if (q.s) { const b = document.createElement('button'); b.type = 'button'; b.className = 'lieu'; b.style.color = SIGNAUX[q.s.k][0]; b.innerHTML = svgS(q.s.k); b.append(q.t); b.onclick = () => { if (G.S && G.state === 'play') { if (this.tk) this.hang(); G.look(q.s.x, q.s.z); } }; p.append(b); } else p.append(q.t); f.append(p); } f.scrollTop = 1e6; this.nonLus(); if (o.suite) o.suite();
    });
    e.querySelector('form').onsubmit = (ev) => { ev.preventDefault(); const t = i.value; i.value = ''; if (t.trim()) LIGNE.dire(t); else if (this.tk) this.hang(); }; e.querySelector('.vite').onclick = (ev) => { const b = ev.target.closest('button'); if (b) LIGNE.dire(b.dataset.v); };
    i.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && this.tk) { ev.stopPropagation(); this.hang(); } }); fil(); return i;
  },
  humain(i) { const N = G.net; return !!N && i !== N.slot && i >= 0 && i < N.go.j.length; }, // un autre joueur, et non un pays de l'ordinateur
  repond() { const q = G.net && LIGNE.nouveaux().reverse().find((e) => this.humain(LIGNE.slotDe(e.pid))); if (!q) return false; this.versJoueur(LIGNE.slotDe(q.pid)); return true; }, // un ami t'a écrit : son dirigeant s'avance
  versJoueur(i) { if (!this.humain(i)) return; if (!$('modal').hidden) this.close(); if (this.mode) this.endPlace(false); this.fermeChoix(); this.talk(i); },
  ecrire() { // raccourci : celui qui vient d'écrire, sinon le dernier à qui tu as parlé, sinon la liste
    const N = G.net; if (!N || this.repond()) return; const L = N.go.j.map((_, i) => i).filter((i) => this.humain(i)), i = L.includes(this.parleA) ? this.parleA : L.length === 1 ? L[0] : -1; if (i >= 0) return this.versJoueur(i); if (!$('modal').hidden) this.close(); this.powers();
  },
  parler(i) { // dans l'écran du dirigeant d'un joueur : ce que vous vous êtes dit, et de quoi répondre
    const pan = $('talk').querySelector('.pan'); if (!pan || pan.classList.contains('route')) return; const nom = G.net.nom(i), pid = G.net.go.j[i].pid, d = document.createElement('div'); d.className = 'conv'; d.innerHTML = '<div class="aq" role="group" aria-label="Destinataires"></div><div class="cv"></div><button type="button" class="autre" hidden></button>'; pan.classList.add('ami'); $('say').after(d);
    const aq = d.firstChild, autre = d.lastChild, noms = { 1: 'Mes alliés', 0: 'Tous' }; let der = '';
    const suite = () => { // qui peut entendre, et qui d'autre attend une réponse
      const C = LIGNE.cibles(); if (!C.includes(LIGNE.cible)) LIGNE.cible = 2; const k = C + '|' + LIGNE.cible; if (k !== der) { der = k; aq.hidden = C.length < 2; aq.textContent = ''; for (const c of C) { const b = document.createElement('button'); b.type = 'button'; b.textContent = c === 2 ? nom : noms[c]; b.setAttribute('aria-pressed', c === LIGNE.cible); b.onclick = () => { LIGNE.cible = c; Snd.play('tap'); LIGNE.fil?.(); }; aq.append(b); } const z = d.querySelector('input'); z.placeholder = ['Écrire à tous', 'Écrire à mes alliés', 'Écrire à ' + nom][LIGNE.cible]; }
      const q = LIGNE.nouveaux().reverse().find((e) => this.humain(LIGNE.slotDe(e.pid))); autre.hidden = !q; if (q) { autre.textContent = q.nom + ' t’a écrit : ' + q.t; autre.onclick = () => this.versJoueur(LIGNE.slotDe(q.pid)); }
    };
    d.addEventListener('pointerdown', (e) => { if (e.target.closest('button') && document.activeElement === d.querySelector('input')) e.preventDefault(); }); // le clavier du téléphone reste ouvert
    return this.boiteMots(d.children[1], PHRASES.jeu, { vide: 'Écris-lui, ou choisis une phrase.', suite, tri: (q) => (LIGNE.cible === 2 ? q.pid === pid || (q.pid === LIGNE.moi.pid && (q.d !== 2 || q.a === i)) : q.d === LIGNE.cible) });
  },
  aQui() { return LIGNE.melange() ? '<div class="aq" role="group" aria-label="Destinataires">' + [[1, 'Alliés'], [0, 'Tous']].map(([v, t]) => '<button type="button" data-d="' + v + '" aria-pressed="' + (LIGNE.dest() === v) + '">' + t + '</button>').join('') + '</div>' : '<small>' + (LIGNE.allies().length ? 'À tes alliés' : 'À tous les joueurs') + '</small>'; },
  clicAQui(e, boite) { const b = e.target.closest('[data-d]'); if (!b) return false; LIGNE.aTous = b.dataset.d === '0'; for (const q of boite.querySelectorAll('[data-d]')) q.setAttribute('aria-pressed', q === b); return true; },
  bulle(e, fn) { // message reçu : toujours montré, même si les notifications du jeu sont réduites
    const T = $('toasts'), d = document.createElement('button'), n = document.createElement('b'); d.className = 'to mot'; d.style.borderLeftColor = hexa(e.hex); n.textContent = e.nom; d.append(n, e.d === 1 ? ' (alliés) : ' : ' : ', e.t); d.onclick = () => { d.remove(); fn(); }; T.append(d); while (T.children.length > 4) T.firstChild.remove(); setTimeout(() => d.remove(), 11000);
  },
  nonLus() { const S = G.S; if (!G.net || !S || G.state !== 'play') return; const n = courrier(S).length + (this.greet ? 1 : 0) + LIGNE.nouveaux().length; $('mailn').hidden = !n; $('mailn').textContent = n; $('b-dip').classList.toggle('ping', n > 0); }, // sur le bouton de la Diplomatie, avec les offres des pays
  /* ---------- signaux ---------- */
  choixSignal() {
    if (this.mode?.k === 'signal') { this.mode = null; return this.fermeChoix(); } const e = $('sigm'); if (!e.hidden) return this.fermeChoix(); if (this.mode) this.endPlace(false);
    e.innerHTML = '<div class="dt"><h2>Signaler</h2>' + this.aQui() + '</div><div class="sgs">' + Object.keys(SIGNAUX).map((k) => '<button type="button" data-s="' + k + '" style="color:' + SIGNAUX[k][0] + '">' + svgS(k) + '<span>' + SIGNAUX[k][1] + '</span></button>').join('') + '</div>'; e.hidden = false; $('b-sig').classList.add('on');
  },
  fermeChoix() { $('sigm').hidden = true; if (this.mode?.k !== 'signal') $('b-sig').classList.remove('on'); },
  vaSignaler(g) { const m = this.mode, n = this.S.n; this.mode = null; $('b-sig').classList.remove('on'); LIGNE.signale(m.s, clamp(g.x, 0.5, n - 0.5), clamp(g.z, 0.5, n - 0.5)); Snd.play('tap'); },
  poseSignal(s) { // trois au plus par joueur : le plus ancien s'efface
    const L = this.sigs.filter((q) => q.o === s.o); if (L.length > 2) this.oteSignal(L[0]); const [c, t] = SIGNAUX[s.k], b = (s.el = document.createElement('button')); b.className = 'sg'; b.style.setProperty('--c', c); b.innerHTML = '<i>' + svgS(s.k) + '</i><span></span>'; b.lastChild.textContent = s.nom + ' : ' + t; b.setAttribute('aria-label', s.nom + ' : ' + t + '. Aller voir'); b.onclick = () => G.look(s.x, s.z); $('sigs').append(b);
    if (!this.sigG) { const a = document.createElement('canvas'); a.width = 1; a.height = 64; const x = a.getContext('2d'), d = x.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, '#000'); d.addColorStop(1, '#ddd'); x.fillStyle = d; x.fillRect(0, 0, 1, 64); this.sigA = new THREE.CanvasTexture(a); this.sigG = new THREE.CylinderGeometry(0.5, 0.5, 1, 20, 1, true).translate(0, 0.5, 0); }
    s.m = new THREE.Mesh(this.sigG, new THREE.MeshBasicMaterial({ color: c, alphaMap: this.sigA, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); s.m.renderOrder = 30; G.R.scene.add(s.m); this.sigs.push(s); this.mini();
  },
  oteSignal(s) { s.el.remove(); if (s.m.parent) s.m.parent.remove(s.m); s.m.material.dispose(); this.sigs = this.sigs.filter((q) => q !== s); },
  signauxFinis() { for (const s of [...this.sigs]) this.oteSignal(s); this.parleA = -1; $('sigm').hidden = true; $('b-sig').classList.remove('on'); if (this.mode?.k === 'signal') this.mode = null; },
  signaux() { // à chaque image : colonne de lumière au sol, étiquette au-dessus, ou au bord de l'écran si le lieu est hors de vue
    const N = G.net, a = $('amis'); if (a.hidden !== !N) { a.hidden = !N; if (!N) this.signauxFinis(); else this.nonLus(); } if (!this.sigs.length) return; const R = G.R, W = this.S.world, v = R.view, t = performance.now(), w = R.w, h = R.h, cs = Math.cos(v.yaw), sn = Math.sin(v.yaw), hb = $('panel').hidden ? 40 : $('panel').offsetHeight + 34;
    for (const s of [...this.sigs]) {
      const age = (t - s.t) / 1000; if (age > this.sigDuree) { this.oteSignal(s); continue; } if (s.m.parent !== R.scene) R.scene.add(s.m); const y = Math.max(0, W.height(s.x, s.z)), H = Math.max(3.2, v.d * 0.2), l = Math.max(0.5, v.d * 0.03) * (1 + 0.14 * Math.sin(age * 6)); s.m.position.set(s.x, y - 0.1, s.z); s.m.scale.set(l, H, l); s.m.material.opacity = 0.85 * Math.min(1, (this.sigDuree - age) / 1.5);
      if (!(s.r > age)) { s.r = age + 0.7; R.marks.push({ x: s.x, z: s.z, c: parseInt(SIGNAUX[s.k][0].slice(1), 16), t: 0 }); }
      const p = R.screen(s.x, y + H, s.z), q = R.screen(s.x, y, s.z), lw = s.lw || (s.lw = s.el.offsetWidth / 2 + 19), vu = p.f && q.f && q.x > 0 && q.x < w && q.y > 50 && q.y < h - 20; s.el.classList.toggle('bord', !vu); let X = clamp(p.x, lw, w - lw), Y = Math.max(p.y, 92), r = 0;
      if (!vu) { const dx = s.x - v.x, dz = s.z - v.z, ex = dx * cs - dz * sn, ey = dx * sn + dz * cs, mx = w / 2 - lw - 4, haut = 130, bas = h - hb, my = (bas - haut) / 2, k = Math.min(mx / Math.max(1e-3, Math.abs(ex)), my / Math.max(1e-3, Math.abs(ey))); X = w / 2 + ex * k; Y = (haut + bas) / 2 + ey * k; r = Math.atan2(ey, ex); s.el.style.setProperty('--r', r + 'rad'); }
      s.el.style.transform = 'translate(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px) translate(-50%,' + (vu ? '-100%' : '-50%') + ')';
    }
  },
  sigMini(x, X, Y, g, Z) { // sur la mini-carte : gros point cerclé, ramené au bord s'il est hors du rond
    for (const s of this.sigs) { let a = X(s.x, s.z) - Z / 2, b = Y(s.x, s.z) - Z / 2; const m = Math.hypot(a, b), r = Z / 2 - 7 * g; if (m > r) { a *= r / m; b *= r / m; } a += Z / 2; b += Z / 2; const c = SIGNAUX[s.k][0], f = ((performance.now() - s.t) / 540 | 0) % 2; for (const [k, t] of [[7.5 + f * 2.5, '#10131c'], [6.3 + f * 2.5, c], [4.6, '#10131c'], [3.6, c]]) { x.fillStyle = t; x.beginPath(); x.arc(a, b, k * g, 0, 7); x.fill(); } }
  },
});

{ // boutons, panneaux et gestes ; les boutons n'apparaissent qu'en ligne
  const neuf = (h, ou) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; ou(e); return e; }, hud = $('hud');
  neuf('<div id="amis" hidden><button id="b-sig" class="rb" aria-label="Signaler un endroit de la carte"><svg viewBox="0 0 24 24"><path fill="#ffd05a" d="M12 2c-4 0-7 3-7 6.800C5 13.500 12 22 12 22s7-8.500 7-13.200C19 5 16 2 12 2z"/><path stroke="#2b1521" stroke-width="2.600" stroke-linecap="round" d="M12 5.500v4.500M12 13.200v.1"/></svg></button></div>', (e) => $('tr').append(e));
  neuf('<div id="sigs"></div>', (e) => hud.prepend(e)); const M = neuf('<section id="sigm" aria-label="Signaler" hidden></section>', (e) => hud.append(e));
  $('b-sig').onclick = () => UI.choixSignal();
  M.addEventListener('click', (e) => { if (UI.clicAQui(e, M)) return; const b = e.target.closest('[data-s]'); if (!b) return; UI.mode = { k: 'signal', s: b.dataset.s }; M.hidden = true; UI.toast((UI.souris ? 'Clique sur' : 'Touche') + ' l’endroit à montrer, sur la carte ou la mini-carte', 'non'); });
  const { top, talk, drawTalk, powers, hang } = UI; Object.assign(UI, {
    top() { top.call(this); this.nonLus(); },
    talk(i, m, txt) { // un ami dit ce qu'il a écrit, et non une phrase toute faite
      if (!this.humain(i)) return talk.call(this, i, m, txt); const N = G.net, pid = N.go.j[i].pid, q = LIGNE.mots.filter((e) => e.pid === pid && !e.s).pop(), neuf = q && !q.vu; LIGNE.cible = neuf && LIGNE.cibles().includes(q.d) ? q.d : 2; this.parleA = i;
      talk.call(this, i, m, txt || (m ? undefined : neuf ? q.t : this.S.players[i].garde ? N.nom(i) + ' est absent pour le moment.' : N.nom(i) + ' t’écoute.')); if (this.souris) $('talk').querySelector('.conv input')?.focus();
    },
    drawTalk() { // le message commencé survit aux changements de l'écran
      const a = $('talk').querySelector('.conv input'), g = a && a.dataset.i === String(this.tk?.i) && [a.value, a === document.activeElement, a.selectionStart, a.selectionEnd]; drawTalk.call(this); const T = this.tk; if (!T || !this.humain(T.i) || (T.view && T.view !== 'main')) return;
      const i = this.parler(T.i); if (!i) return; i.dataset.i = T.i; if (g) { i.value = g[0]; if (g[1]) { i.focus(); i.setSelectionRange(g[2], g[3]); } }
    },
    hang() { const a = document.activeElement; if (a && $('talk').contains(a)) a.blur(); hang.call(this); LIGNE.fil = null; this.nonLus(); },
    powers() { // sous chaque joueur, le dernier message échangé
      powers.call(this); if (!G.net) return; for (const b of $('modal').querySelectorAll('.pw[data-p]')) {
        const i = +b.dataset.p; if (!this.humain(i)) continue; const pid = G.net.go.j[i].pid, L = LIGNE.mots.filter((q) => q.pid === pid || (q.pid === LIGNE.moi.pid && q.d === 2 && q.a === i)), q = L[L.length - 1], n = L.filter((e) => !e.vu && e.pid === pid).length, p = document.createElement('p'); p.className = 'dm'; p.textContent = q ? (q.pid === pid ? '' : 'Toi : ') + q.t : 'Touche pour lui parler'; b.children[1].append(p); if (n) { const s = document.createElement('i'); s.className = 'nb'; s.textContent = n; p.prepend(s); }
      }
    },
  });
  const vv = window.visualViewport; if (vv) { const k = () => { const e = $('talk'), a = document.activeElement, h = e.contains(a) && a.tagName === 'INPUT' ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0; e.style.setProperty('--kb', (h > 60 ? h : 0) + 'px'); if (h > 60) a.scrollIntoView({ block: 'nearest' }); }; vv.addEventListener('resize', k); vv.addEventListener('scroll', k); $('talk').addEventListener('focusout', () => setTimeout(k, 50)); } // clavier du téléphone : l'écran remonte au-dessus
  const tap = UI.tap; UI.tap = function (x, y, dbl, right) { if (this.mode?.k !== 'signal') return tap.call(this, x, y, dbl, right); if (right) { this.mode = null; $('b-sig').classList.remove('on'); return; } this.vaSignaler(G.R.ground3(x, y)); };
  addEventListener('pointerdown', (e) => { // mini-carte pendant un signal ; Alt et clic : montrer tout de suite
    if (!G.net || !G.live()) return; const t = e.target; if (t.id === 'c') { M.hidden = true; if (UI.mode?.k !== 'signal') $('b-sig').classList.remove('on'); if (!e.altKey || e.pointerType !== 'mouse' || e.button) return; const g = G.R.ground3(e.clientX, e.clientY); UI.mode = { k: 'signal', s: 'voir' }; UI.vaSignaler(g); e.stopPropagation(); return; }
    if (UI.mode?.k === 'signal' && t.closest?.('#mini') && !t.closest('button')) { e.stopPropagation(); UI.vaSignaler(UI.mvise(e)); }
  }, true);
  addEventListener('keydown', (e) => { if (!G.net || !G.live() || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return; const k = e.key.toLowerCase(); if (k === 'enter' && UI.mode?.k !== 'place') { if (e.target.closest?.('button')) return; e.preventDefault(); UI.ecrire(); $('talk').querySelector('.conv input')?.focus(); } else if (k === 'j' && !e.repeat) UI.choixSignal(); else if (k === 'escape' && (!M.hidden || UI.mode?.k === 'signal')) { e.stopImmediatePropagation(); M.hidden = true; if (UI.mode?.k === 'signal') UI.mode = null; $('b-sig').classList.remove('on'); } }, true);
}
