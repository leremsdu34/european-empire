/* European Empire — voies des routes commerciales à l'écran : rails et chemins d'un seul tenant, ponts sur l'eau, brèches ; attaque et réparation par le joueur. Aucune règle ici.
   À charger après commerce_vues, avant clavier et main. */
'use strict';
/* ---------- profil d'une voie : points serrés, virages arrondis, pente douce, tabliers de pont ---------- */
const Voie = {
  trace(W, P, rail) { // rend { q : [x, y, z, sol, pont, s], l }
    const Q = [], rond = rail ? 1.9 : 1.2; Q.push(P[0].slice(0, 2)); // d'abord les virages
    for (let i = 1; i < P.length - 1; i++) { const [a, b, c] = [P[i - 1], P[i], P[i + 1]], u = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, v = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, d = Math.min(rond, u / 2, v / 2), A = [b[0] + ((a[0] - b[0]) * d) / u, b[1] + ((a[1] - b[1]) * d) / u], C = [b[0] + ((c[0] - b[0]) * d) / v, b[1] + ((c[1] - b[1]) * d) / v]; for (let k = 0; k <= 6; k++) { const t = k / 6, m = 1 - t; Q.push([m * m * A[0] + 2 * m * t * b[0] + t * t * C[0], m * m * A[1] + 2 * m * t * b[1] + t * t * C[1]]); } }
    Q.push(P[P.length - 1].slice(0, 2)); let l = 0; const S = [0]; for (let i = 1; i < Q.length; i++) S.push((l += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])));
    const n = Math.max(2, Math.ceil(l / 0.45)), q = []; let j = 1; for (let i = 0; i <= n; i++) { const s = (l * i) / n; while (j < Q.length - 1 && S[j] < s) j++; const t = S[j] > S[j - 1] ? (s - S[j - 1]) / (S[j] - S[j - 1]) : 0; q.push([Q[j - 1][0] + (Q[j][0] - Q[j - 1][0]) * t, 0, Q[j - 1][1] + (Q[j][1] - Q[j - 1][1]) * t, 0, 0, s]); }
    const N = W.n, eau = (x, z) => { const k = clamp(Math.floor(z), 0, N - 1) * N + clamp(Math.floor(x), 0, N - 1); return W.water[k] || (W.fleuve && W.fleuve[k]); }, pas = l / n;
    for (let i = 0; i <= n; i++) { const p = q[i], a = q[Math.max(0, i - 1)], b = q[Math.min(n, i + 1)], h = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = ((b[2] - a[2]) / h) * 0.36, nz = (-(b[0] - a[0]) / h) * 0.36, H = [W.height(p[0], p[2]), W.height(p[0] + nx, p[2] + nz), W.height(p[0] - nx, p[2] - nz)]; p[3] = Math.min(...H); p[1] = Math.max(...H); if (p[3] < (rail ? 0.06 : -0.02) && (eau(p[0], p[2]) || p[3] < -0.02)) p[4] = 1; }
    const marge = Math.ceil(0.9 / pas), pont = q.map((p, i) => { if (p[4]) return 1; for (let k = -marge; k <= marge; k++) if (q[i + k] && q[i + k][4]) return 1; return 0; }); q.forEach((p, i) => { p[4] = pont[i]; if (p[4]) p[1] = Math.max(p[1], rail ? 0.62 : 0.34); });
    const g = (rail ? 0.16 : 0.3) * pas; if (rail || pont.includes(1)) { const Y = q.map((p) => p[1]); for (let i = 1; i <= n; i++) Y[i] = Math.max(Y[i], Y[i - 1] - g); for (let i = n - 1; i >= 0; i--) Y[i] = Math.max(Y[i], Y[i + 1] - g); q.forEach((p, i) => { if (rail || Y[i] - p[1] > 0.001) p[1] = Y[i]; }); }
    for (let t = 0; t < (rail ? 4 : 1); t++) { const Y = q.map((p) => p[1]); for (let i = 1; i < n; i++) q[i][1] = Math.max(Y[i] * 0.999, (Y[i - 1] + 2 * Y[i] + Y[i + 1]) / 4); } return { q, l };
  },
  lieu(T, s) { // place et cap à la distance s
    const q = T.q, k = clamp(s / T.l, 0, 1) * (q.length - 1), i = Math.min(q.length - 2, Math.floor(k)), t = k - i, a = q[i], b = q[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  },
  geo(T, rail, era, B) { // B : brèches, en distance sur la voie
    const g = new GB(), q = T.q, PL = { m: era > 5 ? 'concrete' : 'plank' }, trav = era > 6 ? 0x9a9a94 : 0x6b4e35, AC = { m: 'steel' }, mat = new T3.Matrix4(), X = new T3.Vector3(), Y = new T3.Vector3(), Z = new T3.Vector3(), U = new T3.Vector3(0, 1, 0); let pile = 99; const pas = T.l / (q.length - 1);
    const pose = (a, b, fn) => { Z.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = Z.length(); Z.normalize(); X.crossVectors(U, Z).normalize(); Y.crossVectors(Z, X); mat.makeBasis(X, Y, Z).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); g.xf = mat.clone(); fn(L); g.xf = null; };
    for (let i = 0; i < q.length - 1; i++) {
      const a = q[i], b = q[i + 1], s = (a[5] + b[5]) / 2, trou = B.find((v) => v.ko && Math.abs(v.s - s) < 0.75), pont = a[4] && b[4], sol = Math.min(a[3], b[3]), y = (a[1] + b[1]) / 2, cap = Math.atan2(b[0] - a[0], b[2] - a[2]), cx = (a[0] + b[0]) / 2, cz = (a[2] + b[2]) / 2, L = Math.hypot(b[0] - a[0], b[2] - a[2]) + 0.05; pile += pas;
      if (rail && !pont) { const h = y + 0.02 - Math.min(sol, y) + 0.06; g.box(h > 0.3 ? 0.98 : 0.78, h, L + 0.04, cx, y + 0.02 - h, cz, trou ? 0x4d463d : 0x9a948a, { m: h > 0.5 ? 'stone' : 'cobble', taper: 0.94, ry: cap }); }
      if (!rail && !pont) pose(a, b, (L) => g.box(era < 2 ? 0.46 : 0.64, 0.03, L + 0.06, 0, 0.012, 0, trou ? 0x3c3126 : era > 5 ? 0x6e6f70 : era > 3 ? 0xb2a487 : 0xa98c62, { m: era > 5 ? 'concrete' : era > 3 ? 'cobble' : 'dirt' }));
      if (pont) {
        if (pile > 1.7 && y - sol > 0.3) { pile = 0; const fond = Math.min(sol, -0.6) - 0.3, M = { m: era > 5 ? 'concrete' : rail || era > 2 ? 'stone' : 'boisT', ry: cap }, c = era > 5 ? 0xb4b2aa : rail || era > 2 ? 0xa79c88 : 0x6b4e35; if (rail || era > 2) { g.box(0.86, y - 0.1 - fond, 0.3, cx, fond, cz, c, M); g.box(1.0, 0.07, 0.42, cx, y - 0.16, cz, c, M); } else for (const k of [-0.3, 0.3]) g.cyl(0.05, 0.06, y - fond, cx + Math.cos(cap) * k, fond, cz - Math.sin(cap) * k, c, { m: 'plank', seg: 6 }); }
        if (!trou) pose(a, b, (L) => { if (rail) { g.box(0.84, 0.05, L + 0.05, 0, -0.055, 0, 0x5f4a36, PL); for (const k of [-1, 1]) { const c = era > 6 ? 0xc3c7c9 : 0x3f4a45; g.box(0.04, 0.13, L + 0.04, k * 0.44, -0.13, 0, c, AC); g.box(0.035, 0.03, L + 0.04, k * 0.44, 0.24, 0, c, AC); g.box(0.03, 0.26, 0.03, k * 0.44, 0, 0, c, AC); if (era < 7) g.limb(k * 0.44, 0, -L / 2, k * 0.44, 0.25, L / 2, 0.011, 0.011, c, { seg: 4, ...AC }); } } else { g.box(0.86, 0.05, L + 0.04, 0, -0.03, 0, era > 5 ? 0xa9a8a2 : 0x8a6a48, PL); for (const k of [-1, 1]) { g.box(0.035, 0.03, L + 0.04, k * 0.41, 0.17, 0, era > 5 ? 0x9aa0a2 : 0x6b4e35, PL); g.box(0.035, 0.18, 0.035, k * 0.41, 0, 0, era > 5 ? 0x9aa0a2 : 0x6b4e35, PL); } } });
      }
      if (rail && !trou) pose(a, b, (L) => { const m = Math.max(2, Math.round(L / 0.15)); for (let k = 0; k < m; k++) g.box(0.52, 0.022, 0.06, 0, 0.022, ((k + 0.5) / m - 0.5) * L, trav, era > 6 ? { m: 'concrete' } : { m: 'plank' }); for (const k of [-1, 1]) { g.box(0.022, 0.022, L + 0.03, k * 0.165, 0.04, 0, 0x6a4a3a, AC); g.box(0.016, 0.008, L + 0.03, k * 0.165, 0.062, 0, 0xb4b9bb, { m: 'metal' }); } });
    }
    for (const v of B) { // rails tordus, traverses éparpillées ; sur un chemin, un abattis
      if (!v.ko && v.n < 30) continue; const [x, y, z, dx, , dz] = Voie.lieu(T, v.s), cap = Math.atan2(dx, dz), c = Math.cos(cap), d = Math.sin(cap), e = (a, b) => [x + a * c + b * d, z - a * d + b * c], h = (i) => (((Math.imul(v.id + i * 7, 2654435761) >>> 0) % 1000) / 1000) - 0.5;
      if (rail) { for (let i = 0; i < 9; i++) { const [X, Z] = e(h(i) * 1.1, h(i + 20) * 1.5); g.box(0.5, 0.025, 0.06, X, y + 0.03 + (h(i + 40) + 0.5) * 0.1, Z, 0x4a382a, { m: 'plank', ry: h(i + 60) * 6, rz: h(i + 80) * 0.7 }); } if (v.ko) for (const k of [-1, 1]) for (const w of [-1, 1]) { const [X, Z] = e(k * 0.165, w * 0.78), [X2, Z2] = e(k * 0.3, w * 0.35); g.limb(X, y + 0.06, Z, X2, y + 0.42 + h(k + w * 3) * 0.2, Z2, 0.014, 0.012, 0x6a4a3a, { seg: 5, ...AC }); } }
      else for (let i = 0; i < 6; i++) { const [X, Z] = e(-0.5 + h(i) * 0.3, h(i + 20) * 1.1), [X2, Z2] = e(0.5 + h(i + 5) * 0.3, h(i + 30) * 1.1); g.limb(X, y + 0.06 + i * 0.045, Z, X2, y + 0.06 + i * 0.05, Z2, 0.05, 0.045, 0x6b4e35, { seg: 6, m: 'plank' }); }
      for (let i = 0; i < 7; i++) { const [X, Z] = e(h(i + 100) * 1.3, h(i + 120) * 1.5); g.rock(0.05 + (h(i + 140) + 0.5) * 0.06, X, y + 0.04, Z, 0x5c554b, { m: 'rock', k: i % 3 }); }
    } return g.build();
  },
};
{
  const R = Renderer.prototype;
  Object.assign(R, {
    voieDe(r) { const M = this.voiesT || (this.voiesT = new Map()); let v = M.get(r.id); if (!v || v.P !== r.P) { v = { P: r.P, T: Voie.trace(this.S.world, r.P, r.tp === 'rail') }; M.set(r.id, v); } return v.T; },
    voies(K) { // une voie reste posée tant que la route vit
      const S = this.S, A = S.accords || []; for (const [id, v] of K.v) if (!A.includes(v.r) || v.r.P !== v.P) { this.scene.remove(v.m); v.m.geometry.dispose(); K.v.delete(id); } if (this.voiesT) for (const id of this.voiesT.keys()) if (!A.some((r) => r.id === id)) this.voiesT.delete(id);
      for (const r of A) { if (!routeSol(r) || !r.P) continue; const e = Math.min(S.players[r.a].era, S.players[r.b].era), B = r.br || [], sig = e + '|' + B.map((b) => b.id + (b.ko ? 'k' : b.n >= 30 ? 'm' : '')).join(); let v = K.v.get(r.id);
        if (!v || v.sig !== sig) { if (v) { this.scene.remove(v.m); v.m.geometry.dispose(); } const T = this.voieDe(r), l = longueur(r.P) || 1, m = new T3.Mesh(Voie.geo(T, r.tp === 'rail', e, B.map((b) => ({ ...b, s: (b.s / l) * T.l }))), this.mat); m.customDepthMaterial = this.dmat; m.castShadow = true; m.receiveShadow = true; this.scene.add(m); v = { m, r, P: r.P, sig, v: 0 }; K.v.set(r.id, v); }
        const mien = r.a === S.human || r.b === S.human; if (!v.vu && !(v.t > performance.now())) { v.t = performance.now() + 400; v.vu = this.reveal || mien || r.P.some((p) => S.sees(p[0], p[1])) || this.voieDe(r).q.some((p, i) => i % 6 === 0 && S.sees(p[0], p[2])); } v.m.visible = !!v.vu;
        for (const b of B) if (b.ko && v.vu && Math.random() < 0.06) this.parts.add('smoke', b.x + (Math.random() - 0.5) * 0.6, this.world0(b) + 0.2, b.z + (Math.random() - 0.5) * 0.6, 0.8);
      }
    },
    world0(b) { return Math.max(0, this.S.world.height(b.x, b.z)); },
  });
  /* viser un convoi ou une voie, quand rien d'autre n'est sous le doigt */
  const pick = R.pick; R.pick = function (px, py, tol = 30) {
    const h = pick.call(this, px, py, tol), S = this.S; if ((h.e && h.e.u) || !S.raidsOk || !S.accords || !S.accords.length) return h; const g = h.g || this.ground3(px, py); let bc = null, bd = tol > 24 ? 34 : 24;
    for (const r of S.accords) if (!h.e || r.tp === 'air') for (const c of r.cv) { const s = volConvoi(c, S.t), [x, z] = posConvoi(c, s), mien = r.a === S.human || r.b === S.human; if (!mien && !S.sees(x, z)) continue; const q = this.screen(x, Math.max(0, S.world.height(x, z)) + (r.tp === 'air' ? altConvoi(c, s) : 0.4), z), d = Math.hypot(q.x - px, q.y - py); if (q.f && d < bd) { bd = d; bc = { cv: c, rt: r, g }; } } if (bc) return bc; if (h.e) return h;
    let br = null, rd = (tol > 24 ? 20 : 12) * (h.r ? 0.6 : 1); // au plus près de la voie telle qu'on la voit, talus et ponts compris
    for (const r of S.accords) { const v = this.cvK && this.cvK.v.get(r.id); if (!v || !v.m.visible || !r.P) continue; for (const k of this.voieDe(r).q) { const q = this.screen(k[0], k[1], k[2]), d = q.f ? Math.hypot(q.x - px, q.y - py) : 99; if (d < rd) { rd = d; br = { rt: r, k, g }; } } } if (br) br.at = surRoute(br.rt.P, br.k[0], br.k[2]); return br || h;
  };
}
{
  const U = UI, avant = {}; for (const k of ['tap', 'actions', 'route', 'mini']) avant[k] = U[k];
  const soldats = (M, r) => r.tp === 'air' ? M.filter((u) => intercepteur(G.S, u)) : M.filter((u) => UD(u).atk && UD(u).cls !== 'work' && UD(u).cls !== 'air' && estNavire(u) === (r.tp === 'mer')), noms = (S, r) => leaderOf(S.players[r.a]).court + ' et ' + leaderOf(S.players[r.b]).court, mienne = (S, r) => r.a === S.human || r.b === S.human;
  Object.assign(U, {
    tap(x, y, dbl, right) {
      const S = this.S; if (this.mode || !S.raidsOk || !(S.accords || []).length) return avant.tap.call(this, x, y, dbl, right); const h = G.R.pick(x, y, right === undefined ? 32 : 18); if (!h.rt) return avant.tap.call(this, x, y, dbl, right); const r = h.rt, M = this.mine();
      if (mienne(S, r)) { const C = M.filter((u) => u.t === 'colon'), b = (r.br || []).find((q) => h.cv ? q.ko : Math.abs(q.s - h.at.s) < 2.5); if (C.length && b) return this.repare(r, C, b); if (!M.length) return this.routes(); return avant.tap.call(this, x, y, dbl, right); }
      const L = soldats(M, r); if (L.length && (h.cv || routeSol(r))) return this.assaille(r, h.cv, h.at, L); if (M.length) return avant.tap.call(this, x, y, dbl, right); this.toast((h.cv ? 'Convoi' : r.tp === 'rail' ? 'Voie ferrée' : 'Route') + ' entre ' + noms(S, r) + (h.cv && h.cv.w ? ' : ' + h.cv.w + ' ' + RES_NAME[h.cv.wr].toLowerCase() : '') + (refusRaid(S, S.human, r) ? '' : (r.tp === 'air' ? '. Choisis des chasseurs et touche ' : '. Choisis des soldats et touche ') + (h.cv ? r.tp === 'air' ? 'l’avion pour l’abattre' : 'le convoi pour le piller' : 'la voie pour la couper')));
    },
    assaille(r, c, at, L) { // avec accord du joueur quand ce coup de main fâche deux pays en paix
      const S = this.S, non = refusRaid(S, S.human, r); if (non) { Snd.play('no'); return this.toast(non, 'bad'); } const part = () => { const n = G.fait('attaquerRoute', L.map((u) => u.id), r.id, c ? c.id : 0, at ? at.x : 0, at ? at.z : 0); if (n === 0) { Snd.play('no'); return this.toast('Ces troupes ne peuvent pas attaquer cette route', 'bad'); } const [x, z] = c ? posConvoi(c, c.s) : [at.x, at.z]; G.R.marks.push({ x, z, c: 0xff5a3c, t: 0 }); Snd.play('order'); this.toast(r.tp === 'air' ? 'Interception de l’avion-cargo' : c ? 'À la poursuite du convoi' : 'Tes soldats vont couper ' + (r.tp === 'rail' ? 'la voie ferrée' : 'la route'), 'non'); };
      if (!raidEnPaix(S, S.human, r) || heurtEntre(S, S.human, r.a) || heurtEntre(S, S.human, r.b)) return part(); this.confirm(c ? 'Piller ce convoi ?' : 'Couper cette route ?', 'Tu es en paix avec ' + noms(S, r) + '. Ce coup de main les fâchera tous les deux, et la tension peut mener à la guerre.', c ? 'Piller' : 'Couper la route', part);
    },
    repare(r, C, b) { const c = RAID.cout[r.tp]; if (b && b.ko && !b.paye && !this.S.can(this.me, c)) return this.lack(c); const n = G.fait('reparerRoute', C ? C.map((u) => u.id) : [], r.id, b ? b.id : 0); if (n === 0) { Snd.play('no'); return this.toast('Aucun villageois ne peut rejoindre la brèche', 'bad'); } if (b) G.R.marks.push({ x: b.x, z: b.z, c: 0x57e0c8, t: 0 }); Snd.play('order'); this.toast('Réparation de la route en cours', 'non'); },
    /* la cible la plus proche des soldats choisis, parmi ce qu'ils voient */
    cibleRoute(M) { const S = this.S; let m = null; for (const r of S.accords || []) { if (refusRaid(S, S.human, r)) continue; const L = soldats(M, r); if (!L.length) continue; const u = L[0]; for (const c of r.cv) { const [x, z] = posConvoi(c, c.s), d = Math.hypot(x - u.x, z - u.z); if (S.sees(x, z) && (!m || d < m.d)) m = { r, c, d, L }; } if (!r.mort && routeSol(r) && r.P && !coupure(r)) { const q = surRoute(r.P, u.x, u.z); if (q.d < 16 && S.sees(q.x, q.z) && (!m || q.d < m.d)) m = { r, at: q, d: q.d, L }; } } return m; },
    actions(E) {
      const a = avant.actions.call(this, E), S = this.S; if (!S.raidsOk || !(S.accords || []).length || !E.length || !E.every((e) => e.u && e.o === S.human)) return a;
      const C = E.filter((u) => u.t === 'colon'), r = C.length && routesDe(S, S.human).find((q) => coupure(q)); if (r) { const c = RAID.cout[r.tp], b = coupure(r); a.unshift({ id: 'refait', svg: 'talk', label: 'Réparer', hot: 1, cost: b.paye ? undefined : c, name: 'Réparer la route', desc: 'Envoie ces villageois à la brèche. Les convois repartent dès qu’elle est refermée.', fn: () => this.repare(r, C, b) }); }
      const m = !C.length && this.cibleRoute(E); if (m) a.push({ id: 'raid' + (m.c ? 'c' : ''), svg: 'army', label: m.r.tp === 'air' ? 'Abattre' : m.c ? 'Piller' : 'Couper', name: m.r.tp === 'air' ? 'Abattre l’avion-cargo' : m.c ? 'Piller le convoi' : 'Couper la route', desc: m.r.tp === 'air' ? 'Ces chasseurs interceptent l’avion-cargo le plus proche, puis rentrent à la base. Sa cargaison est perdue.' : m.c ? 'Rattrape le convoi le plus proche et s’empare de sa cargaison, s’il n’est pas escorté.' : 'Détruit la voie au point le plus proche. Les convois s’arrêtent jusqu’à la réparation.', fn: () => { const q = this.cibleRoute(this.mine()); if (q) this.assaille(q.r, q.c, q.at, q.L); } }); return a;
    },
    route(e) {
      const S = this.S, H = S.human, r = e.r, moi = mienne(S, r), par = e.par === H, n = e.par >= 0 && S.players[e.par] ? leaderOf(S.players[e.par]).court : '', v = r.tp === 'rail' ? 'ta voie ferrée' : 'ta route';
      if (e.f === 'vise') { if (moi) { Snd.play('alarm'); this.toast(n + ' tire sur ton avion-cargo', 'bad', e); } return; }
      if (e.f === 'abattu') { if (S.sees(e.x, e.z) || moi || par) { G.R.blast(e.x, e.h + Math.max(0, S.world.height(e.x, e.z)), e.z, 1); G.R.blast(e.x, Math.max(0.1, S.world.height(e.x, e.z)), e.z, 1); } const q = e.w ? ' : ' + e.w + ' ' + RES_NAME[e.res].toLowerCase() + ' perdus' : ''; if (par) { Snd.play('done'); this.toast('Avion-cargo abattu' + q, 'good', e); } else if (moi) { Snd.play('alarm'); this.toast(n + ' a abattu ton avion-cargo' + q, 'bad', e); } return; }
      if (e.f === 'attaque') { if (moi) { Snd.play('alarm'); this.toast(n + ' s’en prend à ' + v, 'bad', e); } return; } if (e.f === 'garde') { if (par) this.toast('Ce convoi est escorté : en paix, tes soldats renoncent', 'bad', e); return; }
      if (e.f === 'sabotee') { if (par) { Snd.play('done'); this.toast('La route est coupée', 'good', e); } else if (moi) { Snd.play('alarm'); this.toast(n + ' a coupé ' + v + '. Touche ici pour la réparer', 'bad', e, () => { G.look(e.x, e.z); const b = coupure(r); if (b) this.repare(r, null, b); }); } return; }
      if (e.f === 'reparee') { if (moi) { Snd.play('done'); this.toast((r.tp === 'rail' ? 'Voie ferrée réparée' : 'Route réparée') + ', les convois repartent', 'good', e); } return; } if (e.f === 'sansrien') { if (e.o === H) this.toast('Il te manque de quoi réparer la route', 'bad'); return; } return avant.route.call(this, e);
    },
    mini() { // une croix rouge sur chaque brèche
      avant.mini.call(this); const S = this.S, B = []; for (const r of S.accords || []) if (mienne(S, r)) for (const b of r.br || []) if (b.ko) B.push(b); if (!B.length) return; const cv = $('minic'), k = cv.width / (cv.clientWidth || 116), x = cv.getContext('2d'), Z = cv.height / k, C = this.mcentre(), s = (Z / S.n) * this.mz, y = G.R.view.yaw, a = Math.cos(y), d = Math.sin(y);
      x.save(); x.lineCap = 'round'; for (const b of B) { const q = Z / 2 + ((b.x - C.x) * a - (b.z - C.z) * d) * s, w = Z / 2 + ((b.x - C.x) * d + (b.z - C.z) * a) * s; for (const [l, t] of [[4.5, '#10131c'], [2.2, '#ff5a3c']]) { x.beginPath(); x.moveTo(q - 4, w - 4); x.lineTo(q + 4, w + 4); x.moveTo(q + 4, w - 4); x.lineTo(q - 4, w + 4); x.lineWidth = l; x.strokeStyle = t; x.stroke(); } } x.restore();
    },
  });
}
