/* European Empire — zones couvertes par les missiles, la défense antiaérienne, les canons à longue portée, les radars et les porte-avions.
   Affichage seulement : rien ici ne change la partie. */
'use strict';
const ZONE = { // couleur, voile intérieur, largeur du trait
  soin: [0x4fe08a, 0.13, 0.26],
  air: [0x2fb4ff, 0.16, 0.26], radar: [0xe4ff3a, 0, 0.14], sol: [0xffa02a, 0.13, 0.24], torp: [0x3df0c8, 0.07, 0.2], pont: [0xdfe6ff, 0.03, 0.4], base: [0x2fb4ff, 0, 0.1], crois: [0xff7a1f, 0.02, 0.4], ennemi: [0xff2f1c, 0.16, 0.26],
};
const tireLoin = (d) => d.sol || (d.proj && d.atk && !d.sm && ((d.cls === 'siege' && d.range >= 7) || (d.cls === 'nav' && d.range >= 9)));
function portees(S, e) { // [genre, rayon] de chaque zone d'une unité ou d'un bâtiment
  if (!e.u) { const d = BUILDINGS[e.t]; if (d.soin) return e.p >= 1 ? [['soin', d.soin[0]]] : []; if (d.radar) return e.p >= 1 ? [['radar', d.radar]] : []; if (d.ciel && e.p >= 1) return [['air', S.stats(e).range + e.s / 2]]; return d.atk && e.p >= 1 ? [['sol', S.stats(e).range + e.s / 2]] : []; }
  const d = UD(e); if (d.soin) return [['soin', d.soin[0]]]; if (d.camp === 'tentes') return [['soin', BUILDINGS.tentes.soin[0]]]; if (d.ciel) { const r = S.stats(e).range; return e.rd ? [['air', r], ['base', d.range]] : [['air', r]]; }
  if (d.mis) { const s = S.stats(e); return [['sol', S.portee(e, s, d)], ['torp', s.range], ...(S.croiseur(e) && e.o === S.human && UI.mode?.k === 'crois' ? [['crois', S.rayonCrois()]] : [])]; } if (d.radar) return [['radar', d.radar]]; if (d.nb) return [['pont', S.rayonPont()]]; return tireLoin(d) ? [['sol', S.stats(e).range], ...(S.croiseur(e) && e.o === S.human && UI.mode?.k === 'crois' ? [['crois', S.rayonCrois()]] : [])] : [];
}
/* ce qu'il faut montrer pour la sélection : ses zones ; tout le réseau antiaérien si elle en fait partie ; les missiles ennemis repérés si elle vole ou lance des avions */
function couvertures(S, sel) {
  const L = [], ids = new Set(sel), E = [...ids].map((i) => S.get(i)).filter(Boolean); if (!E.length) return L; const H = S.human, ami = (e) => S.rel[e.o]?.[H] === 2 || e.o === H, met = (e, f) => { for (const [g, r] of portees(S, e)) L.push({ x: e.rx_ ?? e.x, z: e.rz_ ?? e.z, r, g: ami(e) ? g : 'ennemi', f }); };
  for (const e of E) if (e.u ? ami(e) || S.sees(e.x, e.z) : 1) met(e, 1);
  const M = E.filter((e) => e.u && ami(e)), sa = (b) => BUILDINGS[b.t].radar || BUILDINGS[b.t].ciel, fixe = E.some((e) => !e.u && sa(e) && ami(e)), reseau = fixe || M.some((e) => UD(e).ciel || UD(e).radar), vole = M.some((e) => UD(e).cls === 'air' || UD(e).nb);
  if (reseau || vole) for (const u of S.units.values()) { const d = UNITS[u.t]; if (ids.has(u.id)) continue; if (reseau && (d.ciel || d.radar) && ami(u)) met(u, 0.45); else if (vole && d.ciel && S.foe(u.o, H) && S.sees(u.x, u.z)) met(u, 1); }
  for (const b of S.blds.values()) { if (ids.has(b.id) || !sa(b)) continue; if (reseau && ami(b)) met(b, 0.45); else if (vole && BUILDINGS[b.t].ciel && S.foe(b.o, H) && S.sees(b.x, b.z)) met(b, 1); }
  return L.sort((a, b) => b.f - a.f).slice(0, 24);
}
const texteZone = (S, e) => texteZone0(S, e) + (e.u && UD(e).min ? ', ne tire pas à moins de ' + UD(e).min + ' cases' : '');
const texteZone0 = (S, e) => { if (!e.u) return BUILDINGS[e.t].soin && e.p >= 1 ? ', soigne à ' + BUILDINGS[e.t].soin[0] + ' cases' : ''; const d = UD(e); if (d.soin) return ', soigne à ' + d.soin[0] + ' cases'; if (d.camp === 'tentes') return ', soigne à ' + BUILDINGS.tentes.soin[0] + ' cases une fois déployé'; const n = (v) => String(Math.round(v * 10) / 10).replace('.', ','); if (d.ciel) return ', couvre ' + n(S.stats(e).range) + ' cases' + (e.rd ? ' grâce au radar (' + n(d.range) + ' sans)' : ' (' + n(d.range * 1.25) + ' près d’un radar)'); if (d.radar) return ', guide les missiles à ' + d.radar + ' cases'; if (d.mis) { const s = S.stats(e); return ', ' + (S.croiseur(e) ? 'portées : ' + S.rayonCrois() + ' au missile de croisière, ' + n(S.portee(e, s, d)) + ' vers la terre, ' + n(s.range) + ' à la torpille' : (d.mis < 9 ? 'canon' : 'missiles') + ' vers la terre : ' + n(S.portee(e, s, d)) + ' cases, torpilles : ' + n(s.range) + ' cases'); } if (d.nb) return ', rayon des avions : ' + S.rayonPont() + ' cases'; return tireLoin(d) ? ', portée ' + n(S.stats(e).range) + ' cases' + (S.croiseur(e) ? ', ' + S.rayonCrois() + ' au missile de croisière' : '') : ''; };

Renderer.prototype.zonesTir = function (sel) { // un anneau et un voile léger qui épousent le relief
  const S = this.S, W = S.world, N = 96, P = this.zt && this.zt.sc === this.scene ? this.zt : (this.zt = { sc: this.scene, m: [] }), L = couvertures(S, sel);
  while (P.m.length < L.length) {
    const g = new T3.BufferGeometry(), I = [], q = (a, b) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N; I.push(a + i, b + i, a + j, a + j, b + i, b + j); } }; for (let k = 0; k < 4; k++) q(k * N, (k + 1) * N); g.addGroup(0, 3 * N * 6, 0); g.addGroup(3 * N * 6, N * 6, 1);
    g.setIndex(I); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(N * 5 * 3), 3)); const mat = () => new T3.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T3.DoubleSide, fog: false, toneMapped: false }), m = new T3.Mesh(g, [mat(), mat()]); m.frustumCulled = false; m.renderOrder = 1; m.userData.own = 1; this.scene.add(m); P.m.push(m);
  }
  P.m.forEach((m, i) => {
    const c = L[i]; m.visible = !!c; if (!c) return; const [col, voile, trait] = ZONE[c.g], cle = c.x.toFixed(1) + '|' + c.z.toFixed(1) + '|' + c.r.toFixed(1) + '|' + c.g; const l = trait * clamp(this.view.d / 26, 0.7, 3.5);
    if (m.userData.cle !== cle || Math.abs(m.userData.l - l) > 0.03) { // les trois bandes du voile, puis le trait
      m.userData.cle = cle; m.userData.l = l; const a = m.geometry.attributes.position, R = [0.01, c.r * 0.5, c.r * 0.8, c.r - l, c.r]; for (let k = 0; k < 5; k++) for (let j = 0; j < N; j++) { const t = (j / N) * 6.28319, x = clamp(c.x + Math.sin(t) * R[k], 0, S.n - 0.01), z = clamp(c.z + Math.cos(t) * R[k], 0, S.n - 0.01); a.setXYZ(k * N + j, x, Math.max(0, W.height(x, z)) + 0.08, z); } a.needsUpdate = true;
    }
    const [f, t] = m.material; f.color.set(col); f.opacity = voile * (c.f < 1 ? 0.5 : 1); f.visible = voile > 0; t.color.set(col); t.opacity = c.g === 'base' ? 0.55 : 0.95 * c.f;
  });
};
/* troupes à bord : un fanion à la couleur du joueur, avec un soldat et le nombre de passagers, flotte au-dessus de chaque transport chargé, sur mer, sur terre et dans les airs */
const _fanion = {}; function fanionBord(n, o) {
  const k = n + '|' + TEAM[o].hex; if (_fanion[k]) return _fanion[k]; const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'), h = '#' + TEAM[o].hex.toString(16).padStart(6, '0');
  x.lineJoin = 'round'; x.fillStyle = h; x.strokeStyle = '#1c0f18'; x.lineWidth = 14; x.beginPath(); x.roundRect(10, 12, 108, 74, 14); x.moveTo(48, 84); x.lineTo(64, 112); x.lineTo(80, 84); x.stroke(); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.roundRect(12, 14, 104, 70, 12); x.stroke();
  x.fillStyle = '#fff'; x.strokeStyle = '#1c0f18'; x.lineWidth = 7; x.beginPath(); x.arc(38, 34, 9.5, 0, 7); x.moveTo(22, 74); x.quadraticCurveTo(22, 47, 38, 47); x.quadraticCurveTo(54, 47, 54, 74); x.closePath(); x.stroke(); x.fill(); x.font = '800 ' + (n > 9 ? 42 : 52) + 'px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText(n, n > 9 ? 84 : 84, 52); x.fillText(n, 84, 52);
  const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return (_fanion[k] = new T3.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
}
const chiffreVu = (k, id) => !!G.opt[k] || UI.sel.has(id); // masqué, sauf sélection ou case cochée dans « Tes ouvriers »
Renderer.prototype.aBord = function () {
  const S = this.S, P = this.fb && this.fb.sc === this.scene ? this.fb : (this.fb = { sc: this.scene, m: [] }); let i = 0; const k = clamp(this.view.d / 16, 0.62, 2.4) * 0.3;
  for (const u of S.units.values()) { if (!u.cg || !u.cg.length || !this.shown.has(u.id) || (u.o !== S.human && S.rel[u.o]?.[S.human] !== 2) || !chiffreVu('chifBord', u.id)) continue; let m = P.m[i++]; if (!m) { m = new T3.Sprite(fanionBord(1, u.o)); m.center.set(0.5, 0.12); m.renderOrder = 5; this.scene.add(m); P.m.push(m); } const D = UD(u); m.visible = true; m.material = fanionBord(u.cg.length, u.o); m.scale.set(k, k, 1); m.position.set(u.rx_, (D.cls === 'nav' ? hnav(u)[0] : D.cls === 'air' ? (u.ry_ || 2.7) + 0.95 : Math.max(0, S.world.height(u.rx_, u.rz_)) + 1.35) + (UI.sel.has(u.id) ? k * 0.9 : 0), u.rz_); }
  for (; i < P.m.length; i++) P.m[i].visible = false;
};
function zonesMini(S, sel, x) { for (const c of couvertures(S, sel)) { if (c.g === 'base') continue; x.strokeStyle = '#' + ZONE[c.g][0].toString(16).padStart(6, '0'); x.globalAlpha = c.f; x.lineWidth = S.n / 170; x.beginPath(); x.arc(c.x, c.z, c.r, 0, 7); x.stroke(); } x.globalAlpha = 1; }
