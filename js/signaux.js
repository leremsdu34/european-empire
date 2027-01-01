/* European Empire — entre joueurs, en ligne : discuter et se montrer un endroit de la carte.
   Affichage seul : rien ici ne change la partie. Messages et signaux voyagent par reseau.js avec les ordres, et chacun décide chez lui s'il doit les voir (pour tous, ou alliés). */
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
  lus: 0, total: 0, mes: [], seqM: 0, entendus: new Map(),
  videMots() { this.mots = []; this.lus = this.total = 0; this.mes = []; this.entendus = new Map(); },
  note(e) { this.mots.push(e); this.total++; if (this.mots.length > 60) this.mots.shift(); if (this.fil) this.fil(); else UI.nonLus(); },
  /* ---------- dans la partie ---------- */
  allies() { const N = G.net, S = G.S; return N && S ? N.go.j.map((_, i) => i).filter((i) => i !== N.slot && S.rel[N.slot][i] === 2) : []; },
  melange() { const N = G.net, a = this.allies().length; return !!N && a > 0 && a < N.go.j.length - 1; }, // des alliés et des rivaux parmi les joueurs : il faut choisir à qui l'on parle
  dest() { return this.melange() && !this.aTous ? 1 : 0; },
  pourMoi(o, d) { const N = G.net, S = N && N.S; return !!S && (o === N.slot || d !== 1 || S.rel[o][N.slot] === 2); },
  recoitMot([t, d], o) {
    const N = G.net, m = typeof t === 'string' ? motPropre(t) : ''; if (!N || !m || !this.pourMoi(o, d)) return; const moi = o === N.slot, e = { pid: N.go.j[o].pid, nom: N.nom(o), hex: TEAM[o].hex, t: m, d: d === 1 ? 1 : 0 }; this.note(e); if (moi) return; Snd.play('parchemin'); if (!this.fil) UI.bulle(e, () => UI.ecrire());
  },
  recoitSignal([k, x, z, d], o) {
    const N = G.net; if (!N || typeof k !== 'string' || !Object.hasOwn(SIGNAUX, k) || !nombre(x) || !nombre(z) || !this.pourMoi(o, d)) return; const n = N.S.n, s = { k, o, x: clamp(x, 0.5, n - 0.5), z: clamp(z, 0.5, n - 0.5), t: performance.now(), nom: o === N.slot ? 'Toi' : N.nom(o) };
    const e = { pid: N.go.j[o].pid, nom: N.nom(o), hex: TEAM[o].hex, t: SIGNAUX[k][1], d: d === 1 ? 1 : 0, s }; this.note(e); UI.poseSignal(s); if (o === N.slot) return; Snd.play(k === 'att' ? 'clairon' : 'cloche'); if (!this.fil) UI.bulle(e, () => G.look(s.x, s.z));
  },
  dire(t) { t = motPropre(t); if (!t) return; if (G.net) G.net.ordre('mot', [t, this.dest()]); else if (this.vue === 'salon' && this.canal) { this.mes.push([++this.seqM, t]); if (this.mes.length > 4) this.mes.shift(); this.note({ pid: this.moi.pid, nom: this.moi.nom, hex: COULEURS[this.moi.col].hex, t, d: 0 }); this.maj(); } },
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
  boiteMots(e, phrases) { // remplit e : fil, phrases toutes prêtes, saisie
    e.innerHTML = '<div class="fil" role="log" aria-label="Messages"></div><div class="vite">' + phrases.map((t) => '<button type="button" data-v="' + t + '">' + t + '</button>').join('') + '</div><form class="ecr"><input maxlength="140" autocomplete="off" enterkeyhint="send" aria-label="Ton message" placeholder="Ton message"><button class="btn go">Envoyer</button></form>';
    const f = e.querySelector('.fil'), i = e.querySelector('input'), fil = (LIGNE.fil = () => {
      if (!f.isConnected || !f.offsetParent) { if (LIGNE.fil === fil) LIGNE.fil = null; this.nonLus(); return; } /* fermé, ou salon quitté */ f.textContent = ''; if (!LIGNE.mots.length) f.textContent = 'Écris le premier message.'; LIGNE.lus = LIGNE.total; this.nonLus();
      for (const q of LIGNE.mots.slice(-30)) { const p = document.createElement('p'), n = document.createElement('b'); n.textContent = q.pid === LIGNE.moi.pid ? 'Toi' : q.nom; n.style.borderColor = hexa(q.hex); p.append(n, q.d ? ' (alliés) ' : ' '); if (q.s) { const b = document.createElement('button'); b.type = 'button'; b.className = 'lieu'; b.style.color = SIGNAUX[q.s.k][0]; b.innerHTML = svgS(q.s.k); b.append(q.t); b.onclick = () => { if (G.S && G.state === 'play') { if (!G.pc) this.fermeMots(); G.look(q.s.x, q.s.z); } }; p.append(b); } else p.append(q.t); f.append(p); } f.scrollTop = 1e6;
    });
    e.querySelector('form').onsubmit = (ev) => { ev.preventDefault(); const t = i.value; i.value = ''; if (t.trim()) LIGNE.dire(t); else if (G.net) this.fermeMots(); }; e.querySelector('.vite').onclick = (ev) => { const b = ev.target.closest('button'); if (b) LIGNE.dire(b.dataset.v); };
    i.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && G.net) { ev.stopPropagation(); this.fermeMots(); } }); fil(); return i;
  },
  ecrire() { // la partie reste visible et jouable derrière
    if (!G.net) return; if (!$('modal').hidden) this.close(); this.fermeChoix(); const d = $('disc'); d.hidden = false; d.innerHTML = '<div class="dt"><h2>Discussion</h2>' + this.aQui() + '<button type="button" class="sq" data-x aria-label="Fermer la discussion">' + ic('x') + '</button></div><div></div>'; const i = this.boiteMots(d.lastChild, PHRASES.jeu); $('b-mot').classList.add('on'); if (this.souris) i.focus();
  },
  fermeMots() { const d = $('disc'); if (d.hidden) return; d.hidden = true; d.textContent = ''; LIGNE.fil = null; $('b-mot').classList.remove('on'); },
  aQui() { return LIGNE.melange() ? '<div class="aq" role="group" aria-label="Destinataires">' + [[1, 'Alliés'], [0, 'Tous']].map(([v, t]) => '<button type="button" data-d="' + v + '" aria-pressed="' + (LIGNE.dest() === v) + '">' + t + '</button>').join('') + '</div>' : '<small>' + (LIGNE.allies().length ? 'À tes alliés' : 'À tous les joueurs') + '</small>'; },
  clicAQui(e, boite) { const b = e.target.closest('[data-d]'); if (!b) return false; LIGNE.aTous = b.dataset.d === '0'; for (const q of boite.querySelectorAll('[data-d]')) q.setAttribute('aria-pressed', q === b); return true; },
  bulle(e, fn) { // message reçu : toujours montré, même si les notifications du jeu sont réduites
    const T = $('toasts'), d = document.createElement('button'), n = document.createElement('b'); d.className = 'to mot'; d.style.borderLeftColor = hexa(e.hex); n.textContent = e.nom; d.append(n, e.d ? ' (alliés) : ' : ' : ', e.t); d.onclick = () => { d.remove(); fn(); }; T.append(d); while (T.children.length > 4) T.firstChild.remove(); setTimeout(() => d.remove(), 11000);
  },
  nonLus() { const b = $('motn'); if (b) b.textContent = Math.max(0, LIGNE.total - LIGNE.lus) || ''; },
  /* ---------- signaux ---------- */
  choixSignal() {
    if (this.mode?.k === 'signal') { this.mode = null; return this.fermeChoix(); } const e = $('sigm'); if (!e.hidden) return this.fermeChoix(); this.fermeMots(); if (this.mode) this.endPlace(false);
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
  signauxFinis() { for (const s of [...this.sigs]) this.oteSignal(s); this.fermeMots(); $('sigm').hidden = true; $('b-sig').classList.remove('on'); if (this.mode?.k === 'signal') this.mode = null; },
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
  neuf('<div id="amis" hidden><button id="b-mot" class="rb" aria-label="Discuter avec les joueurs"><svg viewBox="0 0 24 24"><path fill="#5cc8ff" d="M2 3h13v9H8l-3.500 3.500V12H2z"/><path fill="#f4e9d2" stroke="#2b1521" stroke-width="1.400" d="M9 9h13.300v9.500H20V22l-4-3.500H9z"/><path stroke="#2b1521" stroke-width="1.800" stroke-linecap="round" d="M12 12.500h7.500M12 15.500h5"/></svg><i id="motn"></i></button><button id="b-sig" class="rb" aria-label="Signaler un endroit de la carte"><svg viewBox="0 0 24 24"><path fill="#ffd05a" d="M12 2c-4 0-7 3-7 6.800C5 13.500 12 22 12 22s7-8.500 7-13.200C19 5 16 2 12 2z"/><path stroke="#2b1521" stroke-width="2.600" stroke-linecap="round" d="M12 5.500v4.500M12 13.200v.1"/></svg></button></div>', (e) => $('tr').append(e));
  neuf('<div id="sigs"></div>', (e) => hud.prepend(e)); const D = neuf('<section id="disc" aria-label="Discussion" hidden></section>', (e) => hud.append(e)), M = neuf('<section id="sigm" aria-label="Signaler" hidden></section>', (e) => hud.append(e));
  $('b-mot').onclick = () => { if (D.hidden) UI.ecrire(); else UI.fermeMots(); }; $('b-sig').onclick = () => UI.choixSignal();
  D.addEventListener('click', (e) => { if (UI.clicAQui(e, D)) return; if (e.target.closest('[data-x]')) UI.fermeMots(); });
  M.addEventListener('click', (e) => { if (UI.clicAQui(e, M)) return; const b = e.target.closest('[data-s]'); if (!b) return; UI.mode = { k: 'signal', s: b.dataset.s }; M.hidden = true; UI.toast((UI.souris ? 'Clique sur' : 'Touche') + ' l’endroit à montrer, sur la carte ou la mini-carte', 'non'); });
  const tap = UI.tap; UI.tap = function (x, y, dbl, right) { if (this.mode?.k !== 'signal') return tap.call(this, x, y, dbl, right); if (right) { this.mode = null; $('b-sig').classList.remove('on'); return; } this.vaSignaler(G.R.ground3(x, y)); };
  addEventListener('pointerdown', (e) => { // mini-carte pendant un signal ; Alt et clic : montrer tout de suite
    if (!G.net || !G.live()) return; const t = e.target; if (t.id === 'c') { if (document.activeElement && D.contains(document.activeElement)) document.activeElement.blur(); M.hidden = true; if (UI.mode?.k !== 'signal') $('b-sig').classList.remove('on'); if (!e.altKey || e.pointerType !== 'mouse' || e.button) return; const g = G.R.ground3(e.clientX, e.clientY); UI.mode = { k: 'signal', s: 'voir' }; UI.vaSignaler(g); e.stopPropagation(); return; }
    if (UI.mode?.k === 'signal' && t.closest?.('#mini') && !t.closest('button')) { e.stopPropagation(); UI.vaSignaler(UI.mvise(e)); }
  }, true);
  addEventListener('keydown', (e) => { if (!G.net || !G.live() || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return; const k = e.key.toLowerCase(); if (k === 'enter' && UI.mode?.k !== 'place') { if (e.target.closest?.('button')) return; e.preventDefault(); UI.ecrire(); $('disc').querySelector('input').focus(); } else if (k === 'j' && !e.repeat) UI.choixSignal(); else if (k === 'escape' && (!D.hidden || !M.hidden || UI.mode?.k === 'signal')) { e.stopImmediatePropagation(); UI.fermeMots(); M.hidden = true; if (UI.mode?.k === 'signal') UI.mode = null; $('b-sig').classList.remove('on'); } }, true);
}
