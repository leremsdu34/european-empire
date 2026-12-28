/* European Empire — portraits filmés des dirigeants : image calculée d'avance, animée par la carte graphique
   (respiration, léger mouvement de tête d'après la profondeur, clignement, parole), devant la cité floutée du peuple. */
'use strict';
const PLAN_VS = 'varying vec2 vU; uniform vec4 uR; uniform float uI; void main(){ vU=uv; vec2 p=position.xy*uR.zw; float c=cos(uI),s=sin(uI); gl_Position=vec4(uR.xy+vec2(p.x*c-p.y*s,p.x*s+p.y*c),0.,1.); }';
class Film {
  constructor(r) {
    this.r = r; this.im = {}; const V4 = (a, b, c, d) => ({ value: new T3.Vector4(a, b, c, d) }), nu = { value: null };
    this.cam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new T3.Scene(); const q = new T3.PlaneGeometry(2, 2), M = (o) => { const m = new T3.Mesh(q, new T3.ShaderMaterial({ depthTest: false, depthWrite: false, ...o })); m.frustumCulled = false; return m; };
    this.flouM = M({ uniforms: { t: nu, uP: { value: new T3.Vector2(1, 1) }, uR: V4(0, 0, 1, 1), uI: { value: 0 } }, vertexShader: PLAN_VS, fragmentShader: 'varying vec2 vU; uniform sampler2D t; uniform vec2 uP; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=0;i<72;i++){ float f=(float(i)+.5)/72., a=float(i)*2.39996; vec3 c=min(texture2D(t,vU+vec2(cos(a),sin(a))*sqrt(f)*uP).rgb,vec3(6.)); float l=1.+dot(c,vec3(.35)); s+=c*l; w+=l; } gl_FragColor=vec4(s/w,1.); }' });
    this.flouS = new T3.Scene(); this.flouS.add(this.flouM);
    this.fond = M({ uniforms: { t: { value: null }, uR: V4(0, 0, 1, 1), uI: { value: 0 }, uT: { value: new T3.Vector3(1, 1, 1) } }, vertexShader: PLAN_VS, fragmentShader: 'varying vec2 vU; uniform sampler2D t; uniform vec3 uT; void main(){ gl_FragColor=vec4(texture2D(t,vU).rgb*uT*.62,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); this.fond.renderOrder = 0; this.sc.add(this.fond);
    const U1 = (this.u = { t: { value: null }, uR: V4(0, 0, 1, 1), uI: { value: 0 }, uH: { value: 1 }, uY: V4(0, 0, 1, 1), uM: V4(0, 0, 1, 1), uY1: V4(0, 0, 1, 1), uY2: V4(0, 0, 1, 1), uM1: V4(0, 0, 1, 1), uM2: V4(0, 0, 1, 1), uD: V4(0, 0, 1, 1), uA: { value: new T3.Vector2() }, uC: { value: 0 }, uP: { value: 0 }, uE: { value: 0 }, uV: { value: 0 }, uT: { value: new T3.Vector3(1, 1, 1) } });
    this.por = M({ transparent: true, premultipliedAlpha: true, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, uniforms: U1, vertexShader: PLAN_VS, fragmentShader: `varying vec2 vU; uniform sampler2D t; uniform float uH,uC,uP,uE,uV; uniform vec4 uY,uM,uY1,uY2,uM1,uM2,uD; uniform vec2 uA; uniform vec3 uT;
 vec4 im(vec2 p){ p=clamp(p,vec2(.001),vec2(.999)); return texture2D(t,vec2(p.x,p.y*uH)); }
 float pr(vec2 p){ p=clamp(p,vec2(.006),vec2(.994)); return texture2D(t,uD.xy+p*uD.zw).r; }
 vec4 pi(vec4 z,vec2 q){ q=clamp(q,vec2(.01),vec2(.99)); return texture2D(t,z.xy+q*z.zw); }
 float bord(vec2 q,float f){ vec2 a=smoothstep(vec2(0.),vec2(f),q)*smoothstep(vec2(0.),vec2(f),1.-q); return a.x*a.y; }
 void main(){ vec2 p=vU; float y=1.-p.y; float bas=smoothstep(.56,.9,y); p.y=y+uE*.0045*bas; p.x=.5+(p.x-.5)*(1.-uE*.006*bas); // y vers le bas, comme dans l'image
 float k=1.-smoothstep(.62,.8,p.y); vec2 q=p; for(int i=0;i<4;i++) q=p-uA*(pr(q)-.45)*(.35+.65*k);
 vec4 c=im(q); vec2 e=(q-uY.xy)/uY.zw; if(uC>.002&&e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){ vec4 d=uC<.5?mix(c,pi(uY1,e),uC*2.):mix(pi(uY1,e),pi(uY2,e),uC*2.-1.); c=mix(c,d,bord(e,.16)); }
 e=(q-uM.xy)/uM.zw; if(uP>.002&&e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){ vec4 d=uP<.5?mix(c,pi(uM1,e),uP*2.):mix(pi(uM1,e),pi(uM2,e),uP*2.-1.); c=mix(c,d,bord(e,.14)); }
 float o=1.-.55*smoothstep(.72,1.02,y); gl_FragColor=vec4(c.rgb*uT*o,c.a)*uV; }` }); this.por.renderOrder = 1; this.sc.add(this.por);
    this.voile = M({ transparent: true, uniforms: { uR: V4(0, 0, 1, 1), uI: { value: 0 }, uS: { value: 0 }, uX: { value: new T3.Vector2(0.25, 0.55) }, uF: { value: 1 } }, vertexShader: PLAN_VS, fragmentShader: 'varying vec2 vU; uniform float uS,uF; uniform vec2 uX; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031+uS); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } void main(){ vec2 d=(vU-uX)*vec2(uF,1.); float v=smoothstep(.35,1.25,length(d)); float g=(h(gl_FragCoord.xy)-.5)*.032; gl_FragColor=vec4(vec3(g>0.?1.:0.),max(v*.62*(g>0.?0.:1.),abs(g))); }' }); this.voile.renderOrder = 3; this.sc.add(this.voile);
    const N = 46, g = new T3.BufferGeometry(), a = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) a[i] = (Math.sin(i * 127.1 + 3) * 43758.5) % 1; g.setAttribute('position', new T3.BufferAttribute(a.map(Math.abs), 3)); // poussières dans la lumière
    this.pou = new T3.Points(g, new T3.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T3.AdditiveBlending, uniforms: { uS: { value: 0 }, uZ: { value: 1 } }, vertexShader: 'uniform float uS,uZ; varying float vA; void main(){ vec3 p=position; vec2 q=fract(vec2(p.x+uS*.006*(p.z+.3)+sin(uS*.3+p.y*9.)*.02,p.y+uS*.004*(.6-p.z)+sin(uS*.23+p.x*7.)*.02)); gl_Position=vec4(q*2.-1.,0.,1.); gl_PointSize=uZ*(2.+7.*p.z*p.z); vA=(.10+.22*(1.-p.z))*(.5+.5*sin(uS*.7+p.x*20.)); }', fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.9,.72)*vA*smoothstep(1.,.2,d),1.); }' })); this.pou.frustumCulled = false; this.pou.renderOrder = 2; this.sc.add(this.pou);
  }
  prepare(n) { // image gardée en mémoire, pas encore sur la carte graphique
    if (!this.im[n]) this.im[n] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete this.im[n]; no(new Error('film ' + n)); }; i.src = 'films/' + n + '.webp'; }); return this.im[n];
  }
  ouvre(n, scene, cam, teinte) { // la cité floutée tout de suite, le visage dès qu'il est chargé
    this.n = n; this.t = 0; this.cl = 1.8; this.pa = 0; this.scene = scene; this.camF = cam; this.fait = ''; this.u.uV.value = 0; this.pret = false; this.u.uT.value.set(...teinte); this.fond.material.uniforms.uT.value.set(...teinte);
    return this.prepare(n).then((i) => { if (this.n !== n) return; const F = FILMS[n], W = i.width, H = i.height, u = this.u, z = (v, q) => v.value.set(q[0] / W, q[1] / H, q[2] / W, q[3] / H); if (this.tex) this.tex.dispose(); const t = (this.tex = new T3.Texture(i)); t.flipY = false; t.premultiplyAlpha = true; t.generateMipmaps = false; t.minFilter = t.magFilter = T3.LinearFilter; t.needsUpdate = true; u.t.value = t; u.uH.value = F.h / H; z(u.uY1, F.y1); z(u.uY2, F.y2); z(u.uM1, F.b1); z(u.uM2, F.b2); z(u.uD, F.d); const P = (v, q) => v.value.set(q[0] / F.w, q[1] / F.h, q[2] / F.w, q[3] / F.h); P(u.uY, F.y); P(u.uM, F.b); this.F = F; this.pret = true; });
  }
  ferme() { this.n = null; if (this.tex) { this.tex.dispose(); this.tex = null; this.u.t.value = null; } this.pret = false; }
  decor(w, h) { // la cité est dessinée une seule fois, puis floutée comme au cinéma
    const k = w + 'x' + h; if (this.fait === k) return; this.fait = k; const r = this.r, gl = r.getContext(), demi = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')), o = { type: demi ? T3.HalfFloatType : T3.UnsignedByteType, depthBuffer: true }, s = Math.min(1, 900 / Math.max(w, h)), W = Math.round(w * s), H = Math.round(h * s);
    if (this.A) { this.A.dispose(); this.B.dispose(); } this.A = new T3.WebGLRenderTarget(W, H, o); this.B = new T3.WebGLRenderTarget(W >> 1, H >> 1, { ...o, depthBuffer: false }); this.camF.aspect = w / h; this.camF.updateProjectionMatrix(); r.setRenderTarget(this.A); r.render(this.scene, this.camF); const m = this.flouM.material.uniforms; m.t.value = this.A.texture; m.uP.value.set((0.036 * H) / W, 0.036); r.setRenderTarget(this.B); r.render(this.flouS, this.cam); r.setRenderTarget(null); this.fond.material.uniforms.t.value = this.B.texture; this.A.dispose();
  }
  image(dt, parle, w, h, haut) {
    this.t += dt; const t = this.t, u = this.u, port = w < h, S = Math.sin; this.decor(w, h);
    const bx = S(t * 0.31) * 0.012, by = S(t * 0.23 + 1) * 0.008, f = this.fond.material.uniforms.uR.value; f.set(-bx * 0.8, -by * 0.8, 1.06 + S(t * 0.07) * 0.012, 1.06 + S(t * 0.07) * 0.012);
    const F = this.F || { w: 810, h: 1012 }, H = port ? Math.max(haut * 1.3, w * 1.34) : Math.max(h * 1.3, w * 0.69), L = (H * F.w) / F.h, yeux = port ? haut * 0.52 : h * 0.45, cx = port ? w / 2 : w * 0.255, y0 = yeux + H * 0.012, cy = y0 + clamp(h * 0.025 - (y0 - H * (0.5 - (F.t || 0.2))), 0, port ? haut * 0.07 : h * 0.085); const zo = 1 + 0.012 * S(t * 0.19) + parle * 0.004; // yeux à 48,8 % de la hauteur de l'image
    u.uR.value.set((cx / w) * 2 - 1 + bx * 0.5, 1 - (cy / h) * 2 + by * 0.4, (L / w) * zo, (H / h) * zo); u.uI.value = S(t * 0.43 + 0.6) * 0.004 + parle * S(t * 2.1) * 0.0025;
    this.pou.material.uniforms.uS.value = t; this.pou.material.uniforms.uZ.value = h / 420 * this.r.getPixelRatio(); const v = this.voile.material.uniforms; v.uS.value = (t * 7.3) % 1; v.uX.value.set(cx / w, 1 - yeux / h); v.uF.value = w / h;
    if (this.pret) { u.uV.value = Math.min(1, u.uV.value + dt * 3); u.uA.value.set(S(t * 0.57) * 0.013 + S(t * 1.31 + 2) * 0.004 + parle * S(t * 3.1) * 0.004, S(t * 0.83 + 1) * 0.007 + parle * S(t * 5.7) * 0.005); u.uE.value = S(t * 1.35) * 0.5 + 0.5;
      this.cl -= dt; if (this.cl < -0.24) this.cl = S(t * 91.7) > 0.75 ? 0.12 : 2.2 + 2.6 * Math.abs(S(t * 53.1)); const c = -this.cl; u.uC.value = c <= 0 ? 0 : c < 0.075 ? c / 0.075 : c < 0.1 ? 1 : Math.max(0, 1 - (c - 0.1) / 0.14);
      const b = parle * clamp(0.32 + 0.42 * S(t * 12.7) + 0.3 * S(t * 19.3 + 1) + 0.22 * S(t * 7.1), 0, 1) * (S(t * 2.3) > -0.82 ? 1 : 0.1); this.pa += (b - this.pa) * Math.min(1, dt * 22); u.uP.value = this.pa < 0.004 ? 0 : this.pa; }
    this.r.render(this.sc, this.cam);
  }
}
