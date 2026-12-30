/* European Empire — routes commerciales, côté écran : négociation avec le dirigeant, liste des routes, convois en 3D, voie ferrée, tracé sur la mini-carte. Aucune règle ici.
   Les modèles des convois sont à la fin d'engins.js. À charger après toutes les autres vues, avant clavier et main. */
'use strict';
/* ---------- convois et voies dans la scène ---------- */
{
  const R = Renderer.prototype, unites = R.syncUnits, d = new T3.Object3D(), col = new T3.Color(), ZERO = [0, 0, 0, 0];
  const modele = (S, r, c) => (r.tp === 'mer' ? UF('marchand', c.e, S.players[r.a].f).m : r.tp === 'air' ? UF('cargo', 7, S.players[r.a].f).m : (r.tp === 'rail' ? 'cvt_' : 'cv_') + c.e);
  const SUITE = { 0: [['cv_0', -0.18, 0.4], ['cv_0', 0.2, 0], ['cv_0', -0.12, -0.45]], 1: [['cv_1', 0, 0], ['cvg_1', -0.3, 0.75]], 2: [['cv_2', 0, 0], ['cvg_2', -0.36, 0.35]] };
  Object.assign(R, {
    syncUnits(al, dt, sel) { unites.call(this, al, dt, sel); this.convois(al); },
    convois(al) {
      const S = this.S, W = S.world, L = S.accords; let K = this.cvK; if (!K || K.sc !== this.scene) K = this.cvK = { sc: this.scene, m: {}, v: new Map() }; for (const k in K.m) K.m[k].count = 0;
      if (L) for (const r of L) for (const c of r.cv) {
        const s = Math.min(c.l, c.s + Math.max(0, S.t - c.ts + (al - 1) * TICK) * c.v), [x, z, ux, uz] = posConvoi(c, s), mien = r.a === S.human || r.b === S.human; if (!this.reveal && !mien && !S.sees(x, z)) continue; if (Math.abs(x - this.view.x) + Math.abs(z - this.view.z) > this.view.d * 4 + 14) continue;
        const [x0, z0] = posConvoi(c, Math.max(0, s - 0.6)), [x1, z1] = posConvoi(c, Math.min(c.l, s + 0.6)), dir = Math.hypot(x1 - x0, z1 - z0) > 0.05 ? Math.atan2(x1 - x0, z1 - z0) : Math.atan2(ux, uz), mer = r.tp === 'mer', air = r.tp === 'air'; // le virage s'arrondit
        const h = (a, b) => Math.max(-0.05, W.height(a, b)); let y = mer ? -0.1 + Math.sin(S.t * 1.25 + c.id) * 0.018 : h(x, z), pente = 0; if (air) { const k = clamp(Math.min(s, c.l - s) / 9, 0, 1); y = Math.max(0, y) + 0.05 + 3.2 * k * k * (3 - 2 * k); } else if (!mer) { pente = Math.atan2(h(x0, z0) - h(x1, z1), Math.hypot(x1 - x0, z1 - z0) || 1); y += r.tp === 'rail' ? 0.02 : 0; }
        const m = modele(S, r, c); col.set(TEAM[r.a].hex);
        for (const [q, px, pz] of (r.tp === 'terre' && SUITE[c.e]) || [[m, 0, 0]]) { // les hommes à pied marchent chacun de leur pas
          const M = K.m[q] || (K.m[q] = this.crowd(unitGeo(q), 90)); if (M.count >= M.cap) continue; const i = M.count++, e = UNIT_SCALE * (r.tp === 'terre' ? STATURE.auto : 1), cs = Math.cos(dir), sn = Math.sin(dir), X = x + (px * cs + pz * sn) * e, Z = z + (pz * cs - px * sn) * e;
          d.position.set(X, px || pz ? h(X, Z) : y, Z); d.rotation.set(px || pz ? 0 : pente, dir, 0, 'YXZ'); d.scale.setScalar(e); d.updateMatrix(); M.setMatrixAt(i, d.matrix);
          M.a.setXYZW(i, s * (r.tp === 'terre' ? 4.4 : 6) + pz * 5, 1, 0, 0); M.b.setXYZW(i, 0, 0, 0, c.e > 5 && !mer ? 1 : 0); M.c.setXYZ(i, col.r, col.g, col.b);
        }
      }
      for (const k in K.m) this.flush(K.m[k]); this.voies(K);
    },
    voies(K) { // une voie ferrée reste posée tant que la route vit
      const S = this.S, W = S.world; for (const [r, v] of K.v) if (!S.accords || !S.accords.includes(r) || r.P !== v.P) { this.scene.remove(v.m); v.m.dispose(); K.v.delete(r); }
      if (S.accords) for (const r of S.accords) {
        if (r.tp !== 'rail' || !r.P) continue; let v = K.v.get(r); if (!v) { const P = r.P, c = { P, l: 0, re: 0 }; for (let i = 1; i < P.length; i++) c.l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const n = Math.max(1, Math.ceil(c.l)), m = this.inst(unitGeo('cv_voie'), n); m.castShadow = false; m.receiveShadow = true; m.count = n; for (let i = 0; i < n; i++) { const s = ((i + 0.5) * c.l) / n, [x, z] = posConvoi(c, s), [a, b] = posConvoi(c, Math.max(0, s - 0.5)), [e, f] = posConvoi(c, Math.min(c.l, s + 0.5)), h = Math.hypot(e - a, f - b) || 1; d.position.set(x, W.height(x, z) + 0.03, z); d.rotation.set(Math.atan2(W.height(a, b) - W.height(e, f), h), Math.atan2(e - a, f - b), 0, 'YXZ'); d.scale.setScalar(1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.instanceMatrix.needsUpdate = true; K.v.set(r, (v = { m, P })); }
        v.m.visible = this.reveal || r.a === S.human || r.b === S.human || P0(S, r);
      }
    },
  });
  const P0 = (S, r) => { const p = r.P[r.P.length >> 1]; return S.sees(p[0], p[1]); };
}
/* ---------- négociation et liste ---------- */
{
  const U = UI, avant = {}; for (const k of ['drawTalk', 'choose', 'powers', 'actions', 'mini']) avant[k] = U[k];
  const A = (v, k) => v + ' ' + RES_NAME[k].toLowerCase(), B = (k, l, c = '', d = 0) => '<button class="btn ' + c + '" data-c="' + k + '"' + (d ? ' disabled' : '') + '>' + l + '</button>', autre = (r, H) => (r.a === H ? r.b : r.a);
  const nomT = (S, a, b, tp) => TRANSPORTS[tp].nom[Math.max(TRANSPORTS[tp].era, Math.min(S.players[a].era, S.players[b].era))], vu = (r, H) => (r.a === H ? r : { ...r, ...vuDe(r) });
  const COURT = { terre: 'Terre', mer: 'Mer', rail: 'Train', air: 'Avion' }, FIN = { terme: 'arrivée à son terme', rompue: 'rompue', guerre: 'coupée par la guerre', vaincu: 'fermée, le pays est tombé', coupee: 'fermée, le passage est coupé', defaut: 'rompue après trois livraisons manquées', perime: 'fermée, la marchandise ne sert plus' };
  Object.assign(U, {
    termes(i) { // point de départ d'une offre : ce que j'ai de trop contre ce qui me manque
      const S = this.S, me = this.me, R = resRoute(S, me.i, i), T = R.slice().sort((a, b) => me[b] / VALEUR[b] - me[a] / VALEUR[a]), cap = capRoute(S, me.i, i, 'terre'), q = Math.min(100, cap), t = T[T.length - 1], tp = Object.keys(TRANSPORTS).find((k) => k !== 'rail' && typeof S.escales(me.i, i, k) !== 'string') || 'terre'; return { gr: T[0], give: q, tr: t, take: clamp(Math.round((q * VALEUR[T[0]]) / VALEUR[t] / 1.25 / 25) * 25, 25, cap), tp, ry: 90, du: 600 };
    },
    contre(c) { const T = this.tk; if (!T) return; T.demande = { ...T.r }; T.r = { ...c }; T.view = 'contre'; },
    drawTalk() {
      const S = this.S, T = this.tk, H = S.human; if (!T) return; if (!S.routesOk || S.o.essai) return avant.drawTalk.call(this); const m = T.m && T.m.kind === 'route' ? T.m : null, v = T.view;
      if (!m && v !== 'route' && v !== 'contre') { avant.drawTalk.call(this); const b = $('talk').querySelector('[data-c="trade"]'); if (b) { b.textContent = 'Échange immédiat'; b.insertAdjacentHTML('beforebegin', B('route', 'Route commerciale')); } return; }
      const haut = $('talk').querySelector('.pan')?.scrollTop || 0, meme = T.vu === v; T.vu = v; const k = T.m; if (m) T.m = null; T.view = 'main'; avant.drawTalk.call(this); T.m = k; T.view = v;
      const pan = $('talk').querySelector('.pan'), ch = pan.querySelector('.ch'); ch.outerHTML = m ? this.vueOffre(vuDe(vuDe(m)), null) + '<div class="ch">' + B('yes', 'Signer', 'go', this.me[m.gr] < m.give) + B('Rneg', 'Négocier') + B('nope', 'Refuser') + '</div>' : v === 'contre' ? this.vueOffre(T.r, T.demande) + '<div class="ch">' + B('Rgo', 'Accepter ses conditions', 'go', this.me[T.r.gr] < T.r.give) + B('Rmod', 'Négocier encore') + B('back', 'Laisser tomber') + '</div>' : this.vueRoute(); pan.classList.add('route'); if (meme) pan.scrollTop = haut;
    },
    vueOffre(d, o) { // les termes, ceux qui ont changé en évidence ; vus du joueur
      const S = this.S, l = (t, v, x) => '<li' + (x ? ' class="neuf"' : '') + '><span>' + t + '</span><b>' + v + '</b>' + (x ? '<small>au lieu de ' + x + '</small>' : '') + '</li>', c = (k, k2) => o && (o[k] !== d[k] || o[k2] !== d[k2]) && A(o[k2], o[k]);
      return '<ul class="terms">' + l('Tu donnes', ic(d.gr) + A(d.give, d.gr), c('gr', 'give')) + l('Tu reçois', ic(d.tr) + A(d.take, d.tr), c('tr', 'take')) + l('Transport', nomT(S, S.human, this.tk.i, d.tp)) + l('Un convoi', 'toutes les ' + rythmeTxt(d.ry)) + l('Durée', dureeTxt(d.du), o && o.du !== d.du && dureeTxt(o.du)) + '</ul>';
    },
    vueRoute() {
      const S = this.S, H = S.human, T = this.tk, d = T.r || (T.r = this.termes(T.i)), R = resRoute(S, H, T.i), cap = capRoute(S, H, T.i, d.tp) || 25, x = (v) => clamp(v, 25, cap); d.give = x(d.give); d.take = x(d.take);
      const res = (n, non) => '<div class="op">' + R.map((k) => '<button data-c="R' + n + ':' + k + '" class="' + (k === d[n] ? 'on' : '') + '" aria-label="' + RES_NAME[k] + '" aria-pressed="' + (k === d[n]) + '">' + ic(k) + '</button>').join('') + '</div>', pas = (n) => '<div class="stp"><button data-c="R' + n + ':-" aria-label="Moins"' + (d[n] <= 25 ? ' disabled' : '') + '>−</button><span>' + d[n] + '</span><button data-c="R' + n + ':+" aria-label="Plus"' + (d[n] >= cap ? ' disabled' : '') + '>+</button></div>';
      const choix = (t, n, L) => '<div class="chx"><p>' + t + '</p><div class="op">' + L.map(([v, l, off]) => '<button data-c="R' + n + ':' + v + '" class="' + (String(d[n]) === String(v) ? 'on' : '') + (off ? ' gris' : '') + '" aria-pressed="' + (String(d[n]) === String(v)) + '">' + l + '</button>').join('') + '</div></div>';
      const TP = Object.keys(TRANSPORTS).filter((k) => S.players[H].era >= TRANSPORTS[k].era).map((k) => [k, COURT[k], typeof S.escales(H, T.i, k) === 'string']), e = S.escales(H, T.i, d.tp), non = typeof e === 'string' ? e : '', mn = (v) => Math.round((v * 60) / d.ry), voie = TRANSPORTS[d.tp].cout && !(T.sauf && routesDe(S, H).some((r) => r.id === T.sauf && r.tp === d.tp)); const c = voie ? coutRoute(d) : { [d.gr]: d.give };
      return '<div class="rt"><div class="duo"><div><p>Je donne <b>' + RES_NAME[d.gr].toLowerCase() + '</b></p>' + res('gr') + pas('give') + '</div><div><p>Je reçois <b>' + RES_NAME[d.tr].toLowerCase() + '</b></p>' + res('tr') + pas('take') + '</div></div>' + choix('Transport', 'tp', TP) + choix('Un convoi toutes les', 'ry', RYTHMES.map((v) => [v, rythmeTxt(v)])) + choix('Durée', 'du', DUREES.map((v) => [v, v ? v / 60 + ' min' : 'Sans limite']))
        + '<p class="note' + (non ? ' avert' : '') + '">' + (non || nomT(S, H, T.i, d.tp) + ', ' + cap + ' au plus par convoi. Environ ' + mn(d.give) + ' ' + RES_NAME[d.gr].toLowerCase() + ' contre ' + mn(d.take) + ' ' + RES_NAME[d.tr].toLowerCase() + ' par minute.' + (voie ? ' Pose de la voie : ' + TRANSPORTS.rail.cout.wood + ' bois et ' + TRANSPORTS.rail.cout.gold + ' or, à ta charge.' : '')) + '</p></div><div class="ch">' + B('Rgo', T.sauf ? 'Proposer ces termes' : 'Proposer', 'go', non || !S.can(this.me, c)) + B('back', 'Retour') + '</div>';
    },
    choose(c) {
      const S = this.S, T = this.tk, [k, v] = c.split(':'); if (!S.routesOk || !T || (k !== 'route' && k[0] !== 'R')) { if (k === 'back' && T) T.sauf = 0; return avant.choose.call(this, c); } Snd.play('tap'); const n = k.slice(1);
      if (k === 'route') { T.view = 'route'; T.r = T.r || this.termes(T.i); } else if (k === 'Rmod') T.view = 'route';
      else if (k === 'Rneg') { const m = T.m; T.r = { gr: m.gr, give: m.give, tr: m.tr, take: m.take, tp: m.tp, ry: m.ry, du: m.du }; T.sauf = m.sauf || 0; G.fait('repondre', m.id, false); T.m = null; T.view = 'route'; this.say('Quelles seraient tes conditions ?'); }
      else if (k === 'Rgo') { const r = G.fait('proposerRoute', T.i, { ...T.r }, T.sauf || 0); if (r) { if (r.ok) { T.view = 'main'; T.sauf = 0; T.r = null; Snd.play('done'); } else if (r.contre) this.contre(r.contre); else T.view = r.key ? 'main' : 'route'; this.say(r.text); } else { T.view = 'main'; this.say('…'); } }
      else { const d = T.r; if (n === 'gr' || n === 'tr') { const o = n === 'gr' ? 'tr' : 'gr'; if (d[o] === v) d[o] = d[n]; d[n] = v; } else if (n === 'give' || n === 'take') d[n] = clamp(d[n] + (v === '+' ? 25 : -25), 25, 500); else d[n] = n === 'tp' ? v : +v; }
      this.drawTalk();
    },
    /* liste */
    routes(retour) {
      const S = this.S, H = S.human, L = routesDe(S, H), fin = () => { clearInterval(this.rtI); this.close(); }, ligne = (r) => { const i = autre(r, H), p = S.players[i], d = vu(r, H), n = r.cv.length; return '<div class="rte"><img alt="" src="' + ecu(p.f, TEAM[i].hex, p.era) + '"><div><h3>' + leaderOf(p).name + '</h3><p class="ec">' + ic(d.gr) + d.give + '<i>contre</i>' + ic(d.tr) + d.take + '</p><p>' + nomT(S, r.a, r.b, r.tp) + ', un convoi toutes les ' + rythmeTxt(r.ry) + '. ' + (r.fin ? 'Encore ' + Math.max(1, Math.ceil((r.fin - S.t) / 60)) + ' min' : 'Sans limite') + '. ' + (r.n ? r.n + (r.n > 1 ? ' voyages réussis' : ' voyage réussi') : 'Premier voyage') + (r.bl ? '. <b class="war">Passage coupé</b>' : '') + '</p></div><div class="bt"><button data-v="' + r.id + '"' + (n ? '' : ' disabled') + '>Voir</button><button data-n="' + r.id + '">Renégocier</button><button data-r="' + r.id + '">Rompre</button></div></div>'; };
      const b = this.modal('<h2>Routes commerciales</h2><p class="sm">' + (L.length ? L.length + ' sur ' + maxRoutes(this.me) + ' possibles à ton époque. Des soldats près d’un convoi le protègent des pillards.' : 'Aucune route pour l’instant. Choisis un dirigeant et négocie : marchandises, quantités, transport, rythme et durée.') + '</p>' + L.map(ligne).join('') + (L.length < maxRoutes(this.me) ? '<h3 class="cl">Ouvrir une route avec</h3>' + S.players.filter((q) => q.i !== H && q.alive).map((q) => '<button class="pw" data-o="' + q.i + '"' + (S.rel[H][q.i] ? '' : ' disabled') + '><img alt="" src="' + ecu(q.f, TEAM[q.i].hex, q.era) + '"><div><h3>' + leaderOf(q).name + '</h3><p>' + stateName(q) + (S.rel[H][q.i] ? '' : ', en guerre contre toi') + '</p></div></button>').join('') : '') + '<button class="btn" data-x>' + (retour ? 'Retour' : 'Fermer') + '</button>', fin);
      b.onclick = (e) => {
        const t = e.target.closest('button'); if (!t) return; const q = t.dataset, r = L.find((z) => z.id === +(q.v || q.n || q.r)); if ('x' in q) { fin(); if (retour) this.powers(); return; } Snd.play('tap');
        if (q.o) { fin(); this.talk(+q.o); return this.choose('route'); } if (!r) return; const i = autre(r, H);
        if (q.v) { fin(); const c = r.cv[0]; if (c) { const [x, z] = posConvoi(c, c.s); G.look(x, z); } } else if (q.n) { fin(); this.talk(i); const d = vu(r, H); this.tk.r = Object.fromEntries(CLES_ROUTE.map((k) => [k, d[k]])); this.tk.sauf = r.id; this.choose('route'); }
        else this.confirm('Rompre cette route ?', 'Les convois déjà partis finiront leur voyage. ' + leaderOf(S.players[i]).court + ' t’en voudra un peu.', 'Rompre la route', () => { G.fait('rompreRoute', r.id); this.routes(retour); }, () => this.routes(retour));
      };
    },
    powers() {
      avant.powers.call(this); const S = this.S; if (!S.routesOk || S.o.essai) return; const x = $('modal').querySelector('[data-x]'), n = routesDe(S, S.human).length, b = document.createElement('button'); b.className = 'btn go'; b.textContent = 'Routes commerciales, ' + n + ' sur ' + maxRoutes(this.me); b.onclick = (e) => { e.stopPropagation(); this.close(); this.routes(true); }; x.before(b);
    },
    actions(E) {
      const a = avant.actions.call(this, E), S = this.S, e = E[0]; if (!S.routesOk || S.o.essai || !e || e.u || e.t !== 'marche' || e.p < 1 || e.o !== S.human) return a; const n = routesDe(S, S.human).length;
      a.unshift({ id: 'routes' + n, svg: 'talk', label: 'Routes ' + n + '/' + maxRoutes(this.me), hot: !n, name: 'Routes commerciales', desc: 'Négocie avec un chef d’État des échanges réguliers : marchandises, quantités, transport, rythme et durée.', fn: () => this.routes() }); return a;
    },
    route(e) { // annonces
      const S = this.S, H = S.human, r = e.r; if (e.f === 'pille' && e.par === H) { Snd.play('done'); return this.toast('Convoi pillé : +' + A(e.w, e.res), 'good', e); } if (r.a !== H && r.b !== H) return; const n = leaderOf(S.players[autre(r, H)]).court;
      if (e.f === 'signe') { Snd.play('tech'); this.toast('Route commerciale ouverte avec ' + n, 'good'); } else if (e.f === 'livre') { if (r.n < 2) { Snd.play('depot_or'); this.toast('Premier convoi rentré. Bénéfice : ' + e.g + ' or pour chaque pays', 'good', e); } }
      else if (e.f === 'pille') { Snd.play('alarm'); this.toast('Convoi pillé par ' + leaderOf(S.players[e.par]).court + '. Escorte-le avec des soldats', 'bad', e); } else if (e.f === 'coupee') this.toast('Route avec ' + n + ' : le passage est coupé', 'bad');
      else if (e.f === 'manque') this.toast(e.o === H ? 'Il te manque ' + RES_NAME[r.a === H ? r.gr : r.tr].toLowerCase() + ' pour ton convoi vers ' + n + '. Trois manques rompent la route' : n + ' n’a pas pu charger le convoi de retour', 'bad');
      else if (e.f === 'fin' && e.how !== 'renego' && !(e.how === 'rompue' && e.par === H)) { Snd.play(e.how === 'terme' ? 'parchemin' : 'no'); const t = e.how === 'terme'; this.toast('Route avec ' + n + ' ' + FIN[e.how] + (t ? '. Touche ici pour la reconduire' : ''), t ? '' : 'bad', null, t ? () => { const p = S.players[autre(r, H)]; if (!p.alive || !S.rel[H][p.i]) return; if (this.mode) this.endPlace(false); this.talk(p.i); const d = vu(r, H); this.tk.r = Object.fromEntries(CLES_ROUTE.map((k) => [k, d[k]])); this.choose('route'); } : null); }
    },
    mini() { // tes routes, en pointillé, et leurs convois
      avant.mini.call(this); const S = this.S, H = S.human, L = (S.accords || []).filter((r) => r.P && r.cv.length + !r.mort && (r.a === H || r.b === H)); if (!L.length) return; const cv = $('minic'), k = cv.width / (cv.clientWidth || 116), x = cv.getContext('2d'), Z = cv.height / k, C = this.mcentre(), s = (Z / S.n) * this.mz, y = G.R.view.yaw, a = Math.cos(y), b = Math.sin(y), P = (p) => [Z / 2 + ((p[0] - C.x) * a - (p[1] - C.z) * b) * s, Z / 2 + ((p[0] - C.x) * b + (p[1] - C.z) * a) * s];
      x.save(); x.lineJoin = 'round'; for (const r of L) { for (const [w, t] of [[3, '#10131c'], [1.5, '#ffe9a8']]) { x.beginPath(); r.P.forEach((p, i) => (i ? x.lineTo(...P(p)) : x.moveTo(...P(p)))); x.setLineDash([4, 3]); x.lineWidth = w; x.strokeStyle = t; x.stroke(); } x.setLineDash([]); for (const c of r.cv) { const [q, w] = P(posConvoi(c, c.s)); x.beginPath(); x.rect(q - 2.5, w - 2.5, 5, 5); x.fillStyle = '#ffe9a8'; x.strokeStyle = '#10131c'; x.lineWidth = 1.2; x.fill(); x.stroke(); } } x.restore();
    },
  });
}
