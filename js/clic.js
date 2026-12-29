/* European Empire — ce que désigne un clic ou un doigt : on vise le dessin réel des bâtiments, des engins et de chaque homme, pas seulement leur milieu.
   Affichage seulement : rien ici ne change la partie. */
'use strict';
{
  const _m = new T3.Matrix4(), _p = new T3.Vector3(), _q = new T3.Vector3(), _up = new T3.Vector3(0, 1, 0), _r = new T3.Quaternion(), _s = new T3.Vector3(), _box = new T3.Box3(), sonde = new T3.Mesh(new T3.BufferGeometry(), new T3.MeshBasicMaterial({ side: T3.DoubleSide }));
  const segment = (px, py, A, B) => { const dx = B.x - A.x, dy = B.y - A.y, t = clamp(((px - A.x) * dx + (py - A.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(A.x + dx * t - px, A.y + dy * t - py); };
  const enveloppe = (P) => { // contour convexe d'un nuage de points de l'écran
    P.sort((a, b) => a.x - b.x || a.y - b.y); const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), f = (L) => { const H = []; for (const p of L) { while (H.length > 1 && cr(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop(); H.push(p); } H.pop(); return H; }; return f(P).concat(f(P.reverse()));
  };
  const ecart = (px, py, H) => { let d = 1e9, dans = H.length > 2; for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length]; d = Math.min(d, segment(px, py, a, b)); if ((b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x) < 0) dans = false; } return dans ? 0 : d; };
  Object.assign(Renderer.prototype, {
    viseUnite(u, px, py, tol, g) { // null, ou { d : écart en points, sur : le dessin est touché, t : distance à la caméra, h : hauteur à l'écran }
      const W = this.S.world, D = UD(u), e = u.vz, ray = this.ray.ray, air = D.cls === 'air', nav = D.cls === 'nav', y0 = air ? u.ry_ || 0 : nav ? -0.1 - (u.pf || 0) * PLONGEE : W.height(u.rx_, u.rz_) + ((e && e.haut) || 0), un = this.h / (2 * Math.tan((this.cam.fov * Math.PI) / 360)), o = _p.set(u.rx_, y0 + 0.4, u.rz_), t = o.distanceTo(ray.origin), k = un / t; // k : points par case
      const s = this.screen(u.rx_, y0 + 0.4, u.rz_); if (!s.f || Math.hypot(s.x - px, s.y - py) > tol + k * (nav || air ? 5 : 2.2)) return null;
      const H = e && e.h, st = UNIT_SCALE * (STATURE[D.cls] || 1); let d = 1e9, sur = false, tt = t, h = k;
      if (H && H.length && u.t !== 'eclaireur') { // une escouade : chaque homme compte, et le sol entre eux aussi
        const cav = D.cls === 'cav', haut = (cav ? 1.5 : 1.02) * st; h = haut * k; for (const q of H) { const y = W.height(q.x, q.z) + (e.haut || 0), a = this.screen(q.x, y + 0.08, q.z), b = this.screen(q.x, y + haut, q.z), r = segment(px, py, a, b) - (cav ? 0.4 : 0.2) * st * k; if (r < d) { d = r; tt = _q.set(q.x, y + 0.4, q.z).distanceTo(ray.origin); } } sur = d <= 0; d = Math.max(0, d); if (!sur && Math.hypot(g.x - u.rx_, g.z - u.rz_) < (cav ? 0.8 : 0.62)) d = Math.min(d, 2);
      } else {
        const geo = unitGeo(D.m); if (!geo.boundingBox) geo.computeBoundingBox(); const b = geo.boundingBox, petit = air && ((u.base && !u.tv) || u.gar) ? 0.5 : 1, ech = UNIT_SCALE * petit * (nav || air || D.eng ? 1 : D.cls === 'siege' ? STATURE.siege : D.m === 'moto' || D.m === 'jeep' || D.attele ? STATURE.auto : STATURE[D.cls] || 1), dir = (!u.gar && e && e.vol && e.vol.dir) ?? (e || u).dir; const c = u.gar || !(e && e.vol) ? (e || u).dir : dir;
        _m.compose(_q.set(u.rx_, y0, u.rz_), _r.setFromAxisAngle(_up, c), _s.setScalar(ech)); const P = []; for (let i = 0; i < 8; i++) { _q.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(_m); P.push(this.screen(_q.x, _q.y, _q.z)); }
        const ys = P.map((q) => q.y); h = Math.max(...ys) - Math.min(...ys); d = ecart(px, py, enveloppe(P)); if (d > tol) return null;
        if (d === 0) { sonde.geometry = geo; sonde.matrixWorld.copy(_m); const L = []; sonde.raycast(this.ray, L); if (L.length) { sur = true; tt = Math.min(...L.map((q) => q.distance)); } else if (D.cls === 'work' || D.cls === 'inf' || D.cls === 'heal' || D.cls === 'arch') sur = true; else d = 1; }
      }
      return d < tol ? { e: u, d, sur, t: tt, h } : null;
    },
    pick(px, py, tol = 30) {
      const S = this.S, W = S.world, doigt = tol > 24, loin = doigt ? 24 : 12, v = new T3.Vector2((px / this.w) * 2 - 1, -(py / this.h) * 2 + 1); this.ray.setFromCamera(v, this.cam); const O = this.ray.ray.origin, g = this.ground3(px, py); this.ray.setFromCamera(v, this.cam);
      /* bâtiments : d'abord le dessin exact, sinon l'emprise */
      let sb = null, st = 1e9, bb = null, bt = 1e9; const L = [], hit = _q; for (const b of S.blds.values()) {
        const m = this.bm.get(b.id); if (!m || !m.visible) continue; const ech = this.scaf.get(b.id); L.length = 0; if (m.geometry.attributes.position) m.raycast(this.ray, L); if (ech && ech.visible) ech.raycast(this.ray, L); for (const q of L) if (q.distance < st) { st = q.distance; sb = b; }
        const h = BUILDINGS[b.t].h * 0.85 * (b.p >= 1 ? 1 : 0.5); _box.min.set(b.i + 0.05, m.position.y, b.j + 0.05); _box.max.set(b.i + b.s - 0.05, m.position.y + h, b.j + b.s - 0.05); if (this.ray.ray.intersectBox(_box, hit)) { const t = hit.distanceTo(O); if (t < bt) { bt = t; bb = b; } }
      }
      /* unités : celle qu'on touche vraiment passe avant celle qu'on frôle ; cachée derrière un bâtiment, elle ne prend pas le clic */
      let su = null, pu = null; for (const u of S.units.values()) { if (!this.shown.has(u.id) || (u.gar && u.ph !== 3)) continue; const q = this.viseUnite(u, px, py, loin, g); if (!q) continue; if (q.sur && (!su || q.t < su.t)) su = q; if (!pu || q.d < pu.d) pu = q; }
      const marge = (q) => Math.max(3, (doigt ? 14 : 7) - q.h * 0.2); // plus l'unité est petite à l'écran, plus on est tolérant
      if (su && (!sb || su.t < st + 0.6)) return { e: su.e }; if (sb) return { e: pu && pu.t < st + 0.6 && pu.d < marge(pu) ? pu.e : sb };
      if (bb) return { e: pu && pu.d < marge(pu) * 1.5 ? pu.e : bb }; if (pu) return { e: pu.e };
      if (this.view.d > 40) { let n = null, nd = loin * 0.8; for (const b of S.blds.values()) { const m = this.bm.get(b.id); if (!m || !m.visible || BUILDINGS[b.t].wall) continue; const s = this.screen(b.x, m.position.y + BUILDINGS[b.t].h * 0.4, b.z), d = Math.hypot(s.x - px, s.y - py); if (s.f && d < nd) { nd = d; n = b; } } if (n) return { e: n }; } // de très haut, un bâtiment ne fait que quelques points
      let rb = null, rd = 0.95; for (const r of W.res) { if (!r || r.amt <= 0 || !S.vis[Math.floor(r.z) * S.n + Math.floor(r.x)]) continue; const d = Math.hypot(r.x - g.x, r.z - g.z) * (r.kind === 'tree' ? 1.25 : r.kind === 'fish' ? 0.62 : 0.8); if (d < rd) { rd = d; rb = r; } } if (rb) return { r: rb, g }; const c = S.cairns.find((q) => Math.hypot(q.x - g.x, q.z - g.z) < 1.6); return c ? { c, g } : { g };
    },
  });
}
