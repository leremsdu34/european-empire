/* European Empire — entre joueurs, en ligne : discuter ; seul ou à plusieurs, poser des repères sur la carte et voir d'où vient une attaque.
   Affichage seul : rien ici ne change la partie. Messages et signaux voyagent par reseau.js avec les ordres, et chacun décide chez lui s'il doit les voir (0 pour tous, 1 alliés, 2 un seul joueur).
   Parler à un joueur se fait dans la Diplomatie, devant son dirigeant, comme avec un pays de l'ordinateur. */
'use strict';
const SIGNAUX = { // couleur, texte, dessin
  zone: ['#f4ecff', 'Zone à retenir', '<path fill="currentColor" d="M12 2c-4 0-7 3-7 6.800C5 13.500 12 22 12 22s7-8.500 7-13.200C19 5 16 2 12 2zm0 9.600a2.900 2.900 0 1 1 0-5.800 2.900 2.900 0 0 1 0 5.800z"/>'],
  att: ['#ff5a3c', 'Attaquer ici', '<path fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" d="M4 4l13 13M20 4 7 17M14 20l6-6M4 14l6 6"/>'],
  def: ['#5cb4ff', 'Défendre ici', '<path fill="currentColor" d="M12 2 4 5v6c0 5.500 3.400 9.300 8 11 4.600-1.700 8-5.500 8-11V5z"/>'],
  voir: ['#ffd05a', 'Regarder ici', '<path fill="none" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round" d="M2 12c2.500-4.500 6-7 10-7s7.500 2.500 10 7c-2.500 4.500-6 7-10 7s-7.500-2.500-10-7z"/><circle cx="12" cy="12" r="3.400" fill="currentColor"/>'],
  ral: ['#5fe08c', 'Rendez-vous ici', '<path fill="currentColor" d="M5 2h2.600v20H5zM9 3h11l-3.500 4L20 11H9z"/>'],
};

const ALERTE = ['#ff2e1f', 'On nous attaque', '<path fill="currentColor" d="M12 2a2 2 0 0 0-2 2v.500C7 5.300 5 8 5 11.500V16l-2 2.500h18L19 16v-4.500C19 8 17 5.300 14 4.500V4a2 2 0 0 0-2-2zM9.500 20a2.500 2.500 0 0 0 5 0z"/>'], sgn = (k) => (k === 'alerte' ? ALERTE : SIGNAUX[k]);
const svgS = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + sgn(k)[2] + '</svg>';
const PHRASES = { jeu: ['Attaquons ensemble !', 'Besoin d’aide !', 'J’arrive', 'D’accord', 'Bien joué', 'Merci'], salon: ['Salut !', 'On joue alliés ?', 'Attends-moi', 'C’est bon pour moi'] };

Object.assign(LIGNE, {
  mes: [], seqM: 0, entendus: new Map(), cible: 2,
  videMots() { this.mots = []; this.mes = []; this.entendus = new Map(); this.cible = 2; },
  note(e) { this.mots.push(e); if (this.mots.length > 80) this.mots.shift(); if (this.fil) this.fil(); UI.nonLus(); },
  nouveaux() { return this.mots.filter((q) => !q.vu && q.pid !== this.moi.pid); }, // reçus, pas encore lus
  /* ---------- dans la partie ---------- */
  allies() { const N = G.net, S = G.S; return N && S ? N.go.j.map((_, i) => i).filter((i) => i !== N.slot && S.rel[N.slot][i] === 2) : []; },
  melange() { const N = G.net, a = this.allies().length; return !!N && a > 0 && a < N.go.j.length - 1; }, // des alliés et des rivaux parmi les joueurs : il faut choisir à qui l'on parle
  pourMoi(o, d, a) { const N = G.net, S = N && N.S; return !!S && (o === N.slot || (d === 2 ? a === N.slot : d !== 1 || S.rel[o][N.slot] === 2)); },
  slotDe(pid) { return G.net ? G.net.go.j.findIndex((q) => q.pid === pid) : -1; },
  recoitMot([t, d, a], o) { // son dirigeant le dit s'il est devant toi, sinon une bulle mène à lui
    const N = G.net, m = typeof t === 'string' ? motPropre(t) : ''; if (!N || !m || !this.pourMoi(o, d, a)) return; const e = { pid: N.go.j[o].pid, nom: N.nom(o), hex: TEAM[o].hex, t: m, d: d === 1 || d === 2 ? d : 0, a }; this.note(e); if (o === N.slot) return; Snd.play('parchemin');
    if (!e.vu) UI.bulle(e, () => UI.versJoueur(o)); else if (UI.tk?.i === o && !UI.tk.m) UI.say(m);
  },
  recoitSignal([k, x, z, d, a, id], o) { // id : repère qui reste jusqu'à ce qu'on l'enlève
    const N = G.net; if (N && k === 'ote') { const s = UI.sigs.find((q) => q.o === o && q.id === id); if (s) UI.oteSignal(s); return; } if (!N || typeof k !== 'string' || !Object.hasOwn(SIGNAUX, k) || !nombre(x) || !nombre(z) || !this.pourMoi(o, d, a)) return; const n = N.S.n, s = { id: Number.isInteger(id) && id > 0 ? id : 0, d, a, k, o, x: clamp(x, 0.5, n - 0.5), z: clamp(z, 0.5, n - 0.5), t: performance.now(), nom: o === N.slot ? 'Toi' : N.nom(o) };
    const e = { pid: N.go.j[o].pid, nom: N.nom(o), hex: TEAM[o].hex, t: SIGNAUX[k][1], d: d === 1 || d === 2 ? d : 0, a, s, vu: 1 }; this.note(e); UI.poseSignal(s); if (o === N.slot) return; Snd.play(k === 'att' ? 'clairon' : 'cloche'); UI.bulle(e, () => G.look(s.x, s.z));
  },
  dire(t) { t = motPropre(t); if (!t) return; if (G.net) { const i = UI.tk ? UI.tk.i : -1, d = this.cibles(i).includes(this.cible) ? this.cible : 2; if (i >= 0) G.net.ordre('mot', d === 2 ? [t, 2, i] : [t, d]); } else if (this.vue === 'salon' && this.canal) { this.mes.push([++this.seqM, t]); if (this.mes.length > 4) this.mes.shift(); this.note({ pid: this.moi.pid, nom: this.moi.nom, hex: COULEURS[this.moi.col].hex, t, d: 0 }); this.maj(); } },
  cibles() { const N = G.net, n = N ? N.go.j.length : 0; return n < 3 ? [2] : this.melange() ? [2, 1, 0] : [2, 0]; }, // à lui, à mes alliés, à tous
  pour: null, // destinataire des repères : [3] moi seul, [2, joueur], [1] mes alliés, [0] tous
  choixPour() { const N = G.net, H = N && N.slot; if (!N) return [[3]]; const L = N.go.j.map((_, i) => i).filter((i) => i !== H).sort((a, b) => (G.S.rel[H][b] === 2) - (G.S.rel[H][a] === 2)); return [[3], ...L.map((i) => [2, i]), ...(L.length > 1 ? (this.melange() ? [[1], [0]] : [[0]]) : [])]; },
  vers() { const C = this.choixPour(), p = this.pour, q = p && C.find((c) => c[0] === p[0] && c[1] === p[1]); return q || C[C.length - 1 - (this.melange() ? 1 : 0)]; }, // à défaut : les alliés, sinon tous
  nomPour([d, a]) { return d === 3 ? 'Moi seul' : d === 2 ? G.net.nom(a) : d === 1 ? 'Mes alliés' : 'Tous'; },
  signale(k, x, z, bref) { // bref : un simple coup d'œil (Alt et clic), qui s'efface ; sinon le repère reste
    const N = G.net, t = performance.now(); if (t - (this.sT || -1e4) < 600) return; this.sT = t; x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10; let [d, a] = this.vers(); const id = bref ? 0 : (Date.now() % 1e9) + 1;
    if (bref && d === 3) d = this.melange() ? 1 : 0; if (!N || d === 3) return UI.poseSignal({ k, o: G.S.human, x, z, t, nom: 'Toi', id, d: 3 }); N.ordre('signal', [k, x, z, d, a ?? 0, id]);
  },
  retire(s) { if (G.net && s.o === G.net.slot && s.d !== 3) G.net.ordre('signal', ['ote', 0, 0, s.d, s.a ?? 0, s.id]); UI.oteSignal(s); }, // le sien s'enlève chez tous, celui d'un ami seulement chez soi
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
  bulle(e, fn) { // message reçu : toujours montré, même si les notifications du jeu sont réduites
    const T = $('toasts'), d = document.createElement('button'), n = document.createElement('b'); d.className = 'to mot'; d.style.borderLeftColor = hexa(e.hex); n.textContent = e.nom; d.append(n, e.d === 1 ? ' (alliés) : ' : ' : ', e.t); d.onclick = () => { d.remove(); fn(); }; T.append(d); while (T.children.length > 4) T.firstChild.remove(); setTimeout(() => d.remove(), 11000);
  },
  nonLus() { const S = G.S; if (!G.net || !S || G.state !== 'play') return; const n = courrier(S).length + (this.greet ? 1 : 0) + LIGNE.nouveaux().length; $('mailn').hidden = !n; $('mailn').textContent = n; $('b-dip').classList.toggle('ping', n > 0); }, // sur le bouton de la Diplomatie, avec les offres des pays
  /* ---------- signaux ---------- */
  panneau(h) { // petit panneau à côté de la mini-carte, ou sur la grande carte si elle est ouverte
    this.fermeChoix(); const g = this.cr && document.querySelector('.crc'), e = document.createElement('section'); e.id = 'sigm'; e.setAttribute('aria-label', 'Repère'); e.innerHTML = h; (g || $('hud')).append(e); if (g) e.className = 'grande'; else { const m = $('mini').getBoundingClientRect(); if (innerHeight < 480) { e.style.left = m.right + 16 + 'px'; e.style.bottom = '8px'; } else { e.style.left = m.left + 'px'; e.style.bottom = innerHeight - m.top + 16 + 'px'; } }
    for (const n of ['pointerdown', 'pointerup', 'pointermove', 'wheel']) e.addEventListener(n, (v) => v.stopPropagation()); return e;
  },
  choixSignal() {
    if (this.mode?.k === 'signal') { this.mode = null; return this.fermeChoix(); } if ($('sigm')) return this.fermeChoix(); if (this.mode) this.endPlace(false); const C = LIGNE.choixPour(), v = LIGNE.vers();
    const e = this.panneau('<div class="dt"><h2>Poser un repère</h2><button class="sq" data-x aria-label="Fermer">' + ic('x') + '</button></div>' + (C.length > 1 ? '<div class="aq" role="group" aria-label="Pour qui"></div>' : '') + '<div class="sgs">' + Object.keys(SIGNAUX).map((k) => '<button type="button" data-s="' + k + '" style="color:' + SIGNAUX[k][0] + '">' + svgS(k) + '<span>' + SIGNAUX[k][1] + '</span></button>').join('') + '</div>'), q = e.querySelector('.aq'); $('b-sig').classList.add('on');
    if (q) for (const c of C) { const b = document.createElement('button'); b.type = 'button'; b.textContent = LIGNE.nomPour(c); b.setAttribute('aria-pressed', c.join() === v.join()); b.onclick = (ev) => { ev.stopPropagation(); LIGNE.pour = c; for (const o of q.children) o.setAttribute('aria-pressed', o === b); }; q.append(b); }
    e.onclick = (ev) => { ev.stopPropagation(); if (ev.target.closest('[data-x]')) return this.fermeChoix(); const b = ev.target.closest('[data-s]'); if (!b) return; this.mode = { k: 'signal', s: b.dataset.s }; if (this.cr) { e.innerHTML = '<p>Touche la carte à l’endroit voulu.</p>'; return; } e.remove(); this.toast((this.souris ? 'Clique sur' : 'Touche') + ' l’endroit voulu, sur le terrain ou la mini-carte', 'non'); };
  },
  ficheSignal(s) { // un repère touché : y aller, ou l'enlever
    const e = this.panneau('<div class="dt"><h2></h2><button class="sq" data-x aria-label="Fermer">' + ic('x') + '</button></div><p></p><div class="ch"><button class="btn go" data-v>Aller voir</button><button class="btn" data-o>Enlever</button></div>'); e.querySelector('h2').textContent = SIGNAUX[s.k][1]; e.querySelector('p').textContent = s.nom !== 'Toi' ? 'Posé par ' + s.nom : s.d === 3 || !G.net ? 'Pour toi seul' : 'Pour ' + (s.d === 2 ? G.net.nom(s.a) : s.d === 1 ? 'tes alliés' : 'tous les joueurs');
    e.onclick = (ev) => { ev.stopPropagation(); const b = ev.target.closest('button'); if (!b) return; this.fermeChoix(); if ('v' in b.dataset) { if (this.cr) this.cr.fin(); G.look(s.x, s.z); } else if ('o' in b.dataset) LIGNE.retire(s); };
  },
  fermeChoix() { $('sigm')?.remove(); if (this.mode?.k !== 'signal') $('b-sig').classList.remove('on'); },
  vaSignaler(g) { const m = this.mode, n = this.S.n; this.mode = null; this.fermeChoix(); LIGNE.signale(m.s, clamp(g.x, 0.5, n - 0.5), clamp(g.z, 0.5, n - 0.5), m.bref); Snd.play('tap'); },
  poseSignal(s) { // brefs : trois au plus par joueur ; repères : huit ; le plus ancien s'efface
    const L = this.sigs.filter((q) => q.o === s.o && !q.id === !s.id && (s.k === 'alerte') === (q.k === 'alerte')); if (L.length > (s.id ? 7 : s.k === 'alerte' ? 4 : 2)) this.oteSignal(L[0]); const [c, t] = sgn(s.k), b = (s.el = document.createElement('button')), A = s.k === 'alerte', txt = A ? t : s.d === 3 ? t : s.nom + ' : ' + t; b.className = 'sg' + (A ? ' alerte' : ''); b.style.setProperty('--c', c); b.innerHTML = '<i>' + svgS(s.k) + '</i><span></span>'; b.lastChild.textContent = txt; b.setAttribute('aria-label', txt);
    b.onclick = () => { if (s.id && !b.classList.contains('bord')) this.ficheSignal(s); else { G.look(s.x, s.z); if (A) this.oteSignal(s); } }; $('sigs').append(b);
    if (!this.sigG) { const a = document.createElement('canvas'); a.width = 1; a.height = 64; const x = a.getContext('2d'), d = x.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, '#000'); d.addColorStop(1, '#ddd'); x.fillStyle = d; x.fillRect(0, 0, 1, 64); this.sigA = new THREE.CanvasTexture(a); this.sigG = new THREE.CylinderGeometry(0.5, 0.5, 1, 20, 1, true).translate(0, 0.5, 0); }
    s.m = new THREE.Mesh(this.sigG, new THREE.MeshBasicMaterial({ color: c, alphaMap: this.sigA, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); s.m.renderOrder = 30; G.R.scene.add(s.m); if (s.id) { s.c = this.cercle(s.x, s.z, c); G.R.scene.add(s.c); } this.sigs.push(s); if (s.id) this.gardeReperes(); this.mini();
  },
  cercle(x, z, c) { // anneau qui épouse le terrain et délimite la zone
    const W = this.S.world, n = 72, p = [], f = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; for (const r of [3.72, 4]) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; p.push(X, Math.max(0, W.height(clamp(X, 0, W.n - 0.01), clamp(Z, 0, W.n - 0.01))) + 0.14, Z); } if (i < n && i % 6 < 4) { const k = i * 2; f.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(f); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); m.renderOrder = 29; return m;
  },
  oteSignal(s) { s.el.remove(); for (const m of [s.m, s.c]) if (m) { if (m.parent) m.parent.remove(m); m.material.dispose(); if (m === s.c) m.geometry.dispose(); } const n = this.sigs.length; this.sigs = this.sigs.filter((q) => q !== s); if (s.id && n > this.sigs.length) this.gardeReperes(); if (this.S && this.S === G.S) this.mini(); },
  signauxFinis() { for (const s of [...this.sigs]) { s.el.remove(); for (const m of [s.m, s.c]) if (m && m.parent) m.parent.remove(m); } this.sigs = []; this.parleA = -1; this.alT = undefined; if (this.mode?.k === 'signal') this.mode = null; this.fermeChoix(); },
  cleReperes() { const o = this.S.o; return [o.seed, o.n, o.map, o.factions.join(), G.net ? G.net.go.id : 'solo'].join('|'); },
  gardeReperes() { if (this.S.o.essai) return; G.store('reperes', { c: this.cleReperes(), L: this.sigs.filter((s) => s.id).map(({ k, o, x, z, id, d, a, nom }) => ({ k, o, x, z, id, d, a, nom })) }); },
  relitReperes() { // partie reprise : les repères posés sont toujours là
    const S = this.S, g = G.store('reperes'); if (!g || S.t < 1 || g.c !== this.cleReperes() || !Array.isArray(g.L)) return; for (const q of g.L.slice(0, 40)) if (q && Object.hasOwn(SIGNAUX, q.k) && nombre(q.x) && nombre(q.z) && Number.isInteger(q.id)) this.poseSignal({ ...q, nom: String(q.nom), t: -1e9 });
  },
  /* ---------- attaques : repère rouge là où l'on est frappé, et tocsin si c'est chez soi ---------- */
  perdu(e) { if (e && e.o === this.S.human && this.S.t - (e.hitT ?? -99) < 1) this.frappe(e.x, e.z, !e.u || UNITS[e.t].cls === 'work'); }, // tombé d'un seul coup : la simulation ne donne pas l'alarme
  frappe(x, z, chez = false) {
    const S = this.S, H = S.human, t = performance.now(), q = this.sigs.find((s) => s.k === 'alerte' && Math.hypot(s.x - x, s.z - z) < 13); if (q) { q.t = t; return; } if (this.cale && t - this.cale.t < 15000 && Math.hypot(this.cale.x - x, this.cale.z - z) < 13) { this.cale.t = t; return; } // déjà vu : pas de nouvelle alarme tant que ce combat dure
    if (!chez) for (const b of S.blds.values()) if (b.o === H && Math.hypot(b.x - x, b.z - z) < 9 + b.s / 2) { chez = true; break; } if (!chez) for (const u of S.units.values()) if (u.o === H && UNITS[u.t].cls === 'work' && Math.hypot(u.x - x, u.z - z) < 1.5) { chez = true; break; }
    this.poseSignal({ k: 'alerte', o: -1, x, z, t, nom: '', d: 3, id: 0 }); if (chez) Snd.tocsin(); else Snd.play('alarm'); this.toast((chez ? 'On attaque chez nous' : 'Nos troupes sont attaquées') + ' ! Touche ici pour voir', 'bad', { x, z });
  },
  attaques() { const m = this.me; if (!m || this.S.human < 0 || m.alarm === undefined || m.alarm === this.alT) return; this.alT = m.alarm; if (this.S.t - m.alarm < 1.5) this.frappe(m.ax, m.az); },
  signaux() { // à chaque image : colonne de lumière au sol, étiquette au-dessus, ou au bord de l'écran si le lieu est hors de vue
    const S = this.S; if (this.sigS !== S) { this.sigS = S; this.signauxFinis(); this.alT = this.me?.alarm; this.relitReperes(); this.nonLus(); } this.attaques(); if (!this.sigs.length) return; const R = G.R, W = S.world, v = R.view, t = performance.now(), w = R.w, h = R.h, cs = Math.cos(v.yaw), sn = Math.sin(v.yaw), hb = $('panel').hidden ? 40 : $('panel').offsetHeight + 34;
    for (const s of [...this.sigs]) {
      const age = (t - s.t) / 1000, calme = age > this.sigDuree; if (calme && !s.id) { if (s.k === 'alerte') this.cale = { x: s.x, z: s.z, t }; this.oteSignal(s); continue; } for (const m of [s.m, s.c]) if (m && m.parent !== R.scene) R.scene.add(m); const y = Math.max(0, W.height(s.x, s.z)), H = calme ? 2.2 : Math.max(3.2, v.d * 0.2), l = Math.max(0.5, v.d * 0.03) * (1 + 0.14 * Math.sin(age * 6)); s.m.visible = !calme; s.m.position.set(s.x, y - 0.1, s.z); s.m.scale.set(l, H, l); s.m.material.opacity = 0.85 * Math.min(1, Math.max(0, this.sigDuree - age) / 1.5); if (s.calme !== calme) { s.calme = calme; s.el.classList.toggle('petit', calme); s.lw = 0; }
      if (!calme && !(s.r > age && s.r < age + 1)) { s.r = age + 0.7; R.marks.push({ x: s.x, z: s.z, c: parseInt(sgn(s.k)[0].slice(1), 16), t: 0 }); }
      const p = R.screen(s.x, y + H, s.z), q = R.screen(s.x, y, s.z), lw = s.lw || (s.lw = s.el.offsetWidth / 2 + 19), vu = p.f && q.f && q.x > 0 && q.x < w && q.y > 50 && q.y < h - 20; s.el.classList.toggle('bord', !vu); s.el.hidden = calme && !vu; if (s.el.hidden) { s.lw = 0; continue; } let X = clamp(p.x, lw, w - lw), Y = Math.max(p.y, 92), r = 0;
      if (!vu) { const dx = s.x - v.x, dz = s.z - v.z, ex = dx * cs - dz * sn, ey = dx * sn + dz * cs, mx = w / 2 - lw - 4, haut = 130, bas = h - hb, my = (bas - haut) / 2, k = Math.min(mx / Math.max(1e-3, Math.abs(ex)), my / Math.max(1e-3, Math.abs(ey))); X = w / 2 + ex * k; Y = (haut + bas) / 2 + ey * k; r = Math.atan2(ey, ex); s.el.style.setProperty('--r', r + 'rad'); }
      s.el.style.transform = 'translate(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px) translate(-50%,' + (vu ? '-100%' : '-50%') + ')';
    }
  },
  /* ---------- sur la grande carte ---------- */
  imgSignal(k) { const I = this.sigI || (this.sigI = {}); if (!I[k]) { const m = (I[k] = new Image()); m.onload = () => { m.pret = 1; if (this.cr) this.cr.dessine(); }; m.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" color="#1b1016">' + sgn(k)[2] + '</svg>'); } return I[k]; },
  sigCarte(x, X, Y, e) { // e : points d'écran par case
    for (const s of this.sigs) { const a = X(s.x), b = Y(s.z), c = sgn(s.k)[0], rond = (r, t) => { x.fillStyle = t; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }; if (s.id) { x.strokeStyle = '#10131c'; x.lineWidth = 4; x.beginPath(); x.arc(a, b, Math.max(17, 4 * e), 0, 7); x.stroke(); x.strokeStyle = c; x.lineWidth = 2; x.stroke(); } rond(13, '#10131c'); rond(11.5, c); const m = this.imgSignal(s.k); if (m.pret) x.drawImage(m, a - 8, b - 8, 16, 16); }
  },
  carteTouche(x, z, r) { // vrai si la touche a servi à un repère
    if (this.mode?.k === 'signal') { this.vaSignaler({ x, z }); return true; } if ($('sigm')) { this.fermeChoix(); return true; } let b = null, d = r; for (const s of this.sigs) if (s.id) { const e = Math.hypot(s.x - x, s.z - z); if (e < d) { d = e; b = s; } } if (b) this.ficheSignal(b); return !!b;
  },
  sigMini(x, X, Y, g, Z) { // sur la mini-carte : gros point cerclé, ramené au bord s'il est hors du rond
    for (const s of this.sigs) { let a = X(s.x, s.z) - Z / 2, b = Y(s.x, s.z) - Z / 2; const neuf = (performance.now() - s.t) / 1000 < this.sigDuree, m = Math.hypot(a, b), r = Z / 2 - 7 * g; if (m > r) { if (!neuf) continue; a *= r / m; b *= r / m; } a += Z / 2; b += Z / 2; const c = sgn(s.k)[0], f = neuf ? ((performance.now() - s.t) / 540 | 0) % 2 : -0.6; for (const [k, t] of [[7.5 + f * 2.5, '#10131c'], [6.3 + f * 2.5, c], [4.6, '#10131c'], [3.6, c]]) { x.fillStyle = t; x.beginPath(); x.arc(a, b, k * g, 0, 7); x.fill(); } }
  },
});

{ // boutons, panneaux et gestes ; les boutons n'apparaissent qu'en ligne
  const neuf = (h, ou) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; ou(e); return e; }, hud = $('hud');
  neuf('<button id="b-sig" class="mzb" aria-label="Poser un repère sur la carte"><svg viewBox="0 0 24 24"><path fill="#ffd05a" d="M12 2c-4 0-7 3-7 6.800C5 13.500 12 22 12 22s7-8.500 7-13.200C19 5 16 2 12 2z"/><circle cx="12" cy="9" r="2.700" fill="#2b1521"/></svg></button>', (e) => { $('mini').append(e); for (const n of ['pointerdown', 'pointerup', 'pointermove']) e.addEventListener(n, (v) => v.stopPropagation()); e.onclick = (v) => { v.stopPropagation(); UI.choixSignal(); }; });
  neuf('<div id="sigs"></div>', (e) => hud.prepend(e));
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
  const tap = UI.tap; UI.tap = function (x, y, dbl, right) { if (this.mode?.k !== 'signal') return tap.call(this, x, y, dbl, right); if (right) { this.mode = null; this.fermeChoix(); return; } this.vaSignaler(G.R.ground3(x, y)); };
  addEventListener('pointerdown', (e) => { // mini-carte pendant un signal ; Alt et clic : montrer tout de suite
    if (!G.live()) return; const t = e.target; if (t.id === 'c') { UI.fermeChoix(); if (!G.net || !e.altKey || e.pointerType !== 'mouse' || e.button) return; const g = G.R.ground3(e.clientX, e.clientY); UI.mode = { k: 'signal', s: 'voir', bref: 1 }; UI.vaSignaler(g); e.stopPropagation(); return; }
    if (UI.mode?.k === 'signal' && t.closest?.('#mini') && !t.closest('button')) { e.stopPropagation(); UI.vaSignaler(UI.mvise(e)); }
  }, true);
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return; const k = e.key.toLowerCase(); if (k === 'escape' && G.S && ($('sigm') || UI.mode?.k === 'signal')) { e.stopImmediatePropagation(); UI.mode = null; UI.fermeChoix(); return; } if (!G.live()) return;
    if (k === 'enter' && G.net && UI.mode?.k !== 'place') { if (e.target.closest?.('button')) return; e.preventDefault(); UI.ecrire(); $('talk').querySelector('.conv input')?.focus(); } else if (k === 'j' && !e.repeat) UI.choixSignal();
  }, true);
}
