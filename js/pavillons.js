/* European Empire — le drapeau du pays flotte sur les forums (bâtiment principal), les bases, les casernes, les aérodromes et les ports.
   Affichage seul. Dessin : drapeau(p) de drapeaux.js, accordé à l'époque ; le toit du mât porte la couleur du joueur.
   Tout est groupé : un seul dessin pour les mâts, un pour les boules, un par drapeau différent. */
'use strict';
{
  const PAVOIS = new Set(['halle', 'armes', 'basemil', 'campement', 'aerodrome', 'port', 'portmil']), L = 1.2, H = 0.8, COINS = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
  const R = Renderer.prototype, sync = R.syncBuildings, tissus = {}, M = new T3.Matrix4(), Q = new T3.Quaternion(), HAUT = new T3.Vector3(0, 1, 0), P = new T3.Vector3(), E = new T3.Vector3(), C = new T3.Color(); let formes;
  const tissu = (p) => { // toile qui ondule ; l'image arrive un instant plus tard
    const k = p.f + p.era; if (tissus[k]) return tissus[k]; const cv = document.createElement('canvas'); cv.width = 192; cv.height = 128; const t = new T3.CanvasTexture(cv); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4;
    const im = new Image(); im.onload = () => { cv.getContext('2d').drawImage(im, 0, 0, 192, 128); t.needsUpdate = true; }; im.src = drapeau(p); const m = (tissus[k] = new T3.MeshBasicMaterial({ map: t, side: T3.DoubleSide, toneMapped: false }));
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying float vPli;').replace('#include <begin_vertex>', 'vec3 transformed=position; float pl=uTime*4.-uv.x*6.5+instanceMatrix[3].x*1.7+instanceMatrix[3].z; transformed.z+=sin(pl)*.13*uv.x; transformed.y+=(sin(uTime*2.6-uv.x*4.)*.05-.06*uv.x)*uv.x; vPli=cos(pl)*uv.x;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPli;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=.88+.16*vPli;');
    }; m.customProgramCacheKey = () => 'pavillon'; return m;
  };
  const groupe = (r, k, geo, mat, n) => { let m = r.pav.m[k]; if (!m || m.max < n) { if (m) { r.scene.remove(m); m.dispose(); } m = r.pav.m[k] = new T3.InstancedMesh(geo, mat, n + 8); m.max = n + 8; m.frustumCulled = false; m.setColorAt(0, C.set(0xffffff)); r.scene.add(m); } return m; };
  R.syncBuildings = function () {
    sync.call(this); const S = this.S, W = S.world; if (!this.pav || this.pav.sc !== this.scene) this.pav = { sc: this.scene, m: {}, lieu: new Map(), cle: '' };
    if (!formes) { const t = new T3.PlaneGeometry(L, H, 10, 1).translate(L / 2, -H / 2, 0); formes = { mat: new T3.CylinderGeometry(0.028, 0.045, 1, 6).translate(0, 0.5, 0), boule: new T3.SphereGeometry(0.1, 10, 8), toile: t, bois: new T3.MeshLambertMaterial({ color: 0xe6e0d2 }), teinte: new T3.MeshLambertMaterial() }; }
    const A = [], yaw = this.view ? this.view.yaw : 0; let cle = yaw.toFixed(2);
    for (const b of S.blds.values()) { if (b.p < 1 || !PAVOIS.has(b.t)) continue; const m = this.bm.get(b.id); if (!m || !m.visible) continue; const p = S.players[b.o], vu = this.reveal || S.sees(b.x, b.z) ? 1 : 0; A.push([b, p, vu]); cle += '|' + b.id + ',' + p.f + p.era + b.o + vu; }
    const X = this.pav; if (cle === X.cle) return; X.cle = cle; const T = {}; for (const a of A) (T[a[1].f + a[1].era] = T[a[1].f + a[1].era] || []).push(a);
    const mats = groupe(this, 'mat', formes.mat, formes.bois, A.length), boules = groupe(this, 'boule', formes.boule, formes.teinte, A.length); let n = 0; for (const k in X.m) X.m[k].count = 0;
    for (const k in T) {
      const toile = groupe(this, 'f' + k, formes.toile, tissu(T[k][0][1]), T[k].length); let i = 0;
      for (const [b, p, vu] of T[k]) {
        let q = X.lieu.get(b.id); if (!q) { const d = b.s / 2 - 0.22, c = COINS.map(([x, z]) => [b.x + x * d, b.z + z * d]).map(([x, z]) => [x, z, W.height(x, z), W.water[Math.floor(z) * W.n + Math.floor(x)] ? 1 : 0]), g = c.find((e) => !e[3]) || c[0]; q = [g[0], Math.max(g[2], this.bm.get(b.id).position.y) - 0.1, g[1], clamp(BUILDINGS[b.t].h + 0.9, 3, 4.6)]; if (b.t === 'aerodrome') { q[0] = b.x + b.s / 2 - 0.08; q[2] = b.z - 0.35; } /* hors de la piste */ X.lieu.set(b.id, q); }
        const [x, y, z, h] = q, f = vu ? 1 : 0.45; Q.identity(); mats.setMatrixAt(n, M.compose(P.set(x, y, z), Q, E.set(1, h, 1))); mats.setColorAt(n, C.setScalar(f)); boules.setMatrixAt(n, M.compose(P.set(x, y + h, z), Q, E.set(1, 1, 1))); boules.setColorAt(n++, C.set(TEAM[p.i].hex).multiplyScalar(f));
        Q.setFromAxisAngle(HAUT, yaw); toile.setMatrixAt(i, M.compose(P.set(x, y + h - 0.12, z), Q, E)); toile.setColorAt(i++, C.setScalar(f));
      }
      toile.count = i;
    }
    mats.count = boules.count = n; for (const k in X.m) { const m = X.m[k]; m.visible = m.count > 0; if (m.visible) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } if (X.lieu.size > A.length + 60) X.lieu.clear();
  };
}
