/* European Empire — bases aériennes (parties v >= 22) : appareils garés sur le tarmac des aérodromes, ponts du porte-avions et du porte-hélicoptères. Aucune dépendance à l'affichage.
   Aérodrome : l'appareil reste une unité de la carte. u.gar : son aérodrome ; u.gi : sa place (-1 : à l'abri dans le hangar) ; u.ht : hauteur, de 0 au sol à 1 en vol ;
     u.ph : 0 garé, 1 roule vers la piste, 2 prend de la vitesse, 3 monte, 4 monte à la verticale, 5 finale, 6 freine sur la piste, 7 rejoint sa place, 8 descend à la verticale.
   Navire : l'appareil quitte la carte et entre dans v.pont. v.lq : départs en attente ; v.fq : appareils en fabrication ; u.base : son navire ; j.pl : sa place sur le pont. */
'use strict';
const TARMAC = { piste: 1.42, ouest: -1.6, est: 1.6, porte: [-1.2, -0.8], places: [[-1.2, 0.08, 'cargo', 'aeronef6'], [-0.28, 0.12, 'chasseur', 'avionpont', 'aeronef6'], [0.34, 0.12, 'chasseur', 'avionpont'], [1.3, -0.22, 'aeronef', 'aeronef6'], [1.3, 0.62, 'drone']] };
const PONT_ADMET = { porteavions: ['avionpont', 'aeronef', 'chasseur', 'drone'], transport: ['aeronef'] }, PONT_FAIT = { porteavions: ['avionpont', 'aeronef'], transport: ['aeronef'] };
const V_FREGATE = 35; // le plus grand navire de guerre contemporain tire aussi des missiles de croisière ; une partie solo plus ancienne le reçoit quand on la reprend (o.sq)
const CROIS = { charge: 20, vitesse: 13, force: 2.4, navire: 3.17, zone: 1.7 }; // missile de croisière : secondes de recharge, cases par seconde, force par rapport à un tir ordinaire (sous-marin, puis navire : le même missile), rayon de l'explosion
const vertical = (u) => u.t === 'aeronef';
const estBase = (S, e) => !!e && e.hp > 0 && (e.u ? S.capPont(e) > 0 : S.o.v >= V_BASES && e.t === 'aerodrome' && e.p >= 1);

Object.assign(Sim.prototype, {
  /* ---------- aérodrome ---------- */
  abrite(e) { return !!e.gar && !(e.ht > 0.3); }, // à terre dans un aérodrome : on vise la base, pas l'appareil
  auSol(b) { const L = []; for (const u of this.units.values()) if (u.gar === b.id && !u.ph) L.push(u); return L; },
  placeTarmac(b, u) { const k = u.t === 'aeronef' && u.e < 7 ? 'aeronef6' : u.t, pris = new Set(); for (const q of this.units.values()) if (q !== u && q.gar === b.id && q.gi >= 0) pris.add(q.gi); return TARMAC.places.findIndex((p, i) => !pris.has(i) && p.includes(k)); },
  garer(u, b) { u.gar = b.id; u.ph = 0; u.ht = 0; u.sol = 0; u.gi = this.placeTarmac(b, u); const q = u.gi < 0 ? TARMAC.porte : TARMAC.places[u.gi]; u.x = u.px = b.x + q[0]; u.z = u.pz = b.z + q[1]; u.dir = 0; },
  dotation(b) { // le premier aérodrome d'un joueur est livré avec un appareil de chaque sorte
    b.dot = 1; const p = this.players[b.o]; if (p.dot) return; p.dot = 1; for (const t of ['cargo', 'chasseur', 'aeronef', 'drone']) if (UNITS[t].era <= p.era) this.garer(this.addUnit(t, b.o, b.x, b.z), b);
  },
  baseProche(u, r) { let best = null, bd = r; for (const b of this.blds.values()) { if (b.o !== u.o || b.t !== 'aerodrome' || b.p < 1) continue; const d = MM.hypot(b.x - u.x, b.z - u.z); if (d < bd) { bd = d; best = b; } } return best; },
  verse(u, x, z, v, eps) { // avance droit vers un point ; vrai si arrivé
    const dx = x - u.x, dz = z - u.z, d = MM.hypot(dx, dz), m = v * TICK; if (d <= m + (eps || 0.02)) { u.x = x; u.z = z; return true; } u.dir = turn(u.dir, MM.atan2(dx, dz), 0.3); u.x += (dx / d) * m; u.z += (dz / d) * m; u.mv = 1; return false;
  },
  tickTarmac(u, st) { // vrai tant que l'aérodrome s'occupe de l'appareil
    const o = u.ord, veut = o.k !== 'idle' && !(o.k === 'gare' && o.id === u.gar);
    if (!u.gar) {
      if (o.k === 'gare') return this.approcheBase(u, o, st);
      if ((this.tickN + u.id) % 20 === 0 && o.k === 'idle' && !u.act && !u.sol && !(u.cg && u.cg.length) && UNITS[u.t].from === 'aerodrome') { // plus rien à faire : il rentre s'il est tout près ; ceux des ordinateurs rentrent toujours
        const v = u.base && this.units.get(u.base); if (v && MM.hypot(v.x - u.x, v.z - u.z) < 6 && this.admet(v, u)) { this.set(u, { k: 'apponte' }); return false; }
        const b = this.baseProche(u, this.players[u.o].ai ? 60 : 7); if (b) { this.set(u, { k: 'gare', id: b.id }); return true; }
      } return false;
    }
    const b = this.blds.get(u.gar), T = TARMAC; if (!b) { u.gar = 0; u.ph = 0; u.ht = 1; if (o.k === 'gare') this.set(u, { k: 'idle' }); return false; } // base détruite : il s'envole
    u.act = 0; const X = b.x, zp = b.z + T.piste;
    switch (u.ph) {
      case 0: {
        const mx = this.maxHp(u); if (u.hp < mx) u.hp = Math.min(mx, u.hp + (mx * TICK) / 25); if (u.mun !== undefined) u.mun = 8; if (o.k === 'gare') this.set(u, { k: 'idle' });
        if (veut) { if (vertical(u)) { if (u.gi < 0) { const i = this.placeTarmac(b, u); if (i < 0 && this.t < (b.pt || 0)) return true; b.pt = this.t + 1.2; } u.ph = 4; this.ev.push({ k: 'envol', o: u.o, x: u.x, z: u.z, t: u.t }); return true; } if (this.t < (b.pt || 0)) return true; b.pt = this.t + 1.5; u.ph = 1; u.et = 0; return true; }
        if (u.gi < 0 && (this.tickN + u.id) % 20 === 0) { const i = this.placeTarmac(b, u); if (i >= 0) { u.gi = i; u.ph = 7; u.et = 2; } } // une place s'est libérée : il sort du hangar
        return true;
      }
      case 1: { if (!veut) { u.ph = 7; u.et = 1; return true; } if (!u.et) { if (this.verse(u, u.x, zp, 1.9)) u.et = 1; } else if (this.verse(u, X + T.ouest, zp, 2.3)) { u.dir = turn(u.dir, Math.PI / 2, 0.22); if (MM.sin(u.dir) > 0.998 && this.t >= (b.pi || 0)) { b.pi = this.t + 1.2; u.ph = 2; u.vp = 0.4; u.gi = -1; this.ev.push({ k: 'envol', o: u.o, x: u.x, z: u.z, t: u.t }); } } return true; }
      case 2: { u.vp = Math.min(st.speed, u.vp + 3.4 * TICK); if (this.verse(u, X + T.est, zp, u.vp)) u.ph = 3; return true; }
      case 3: { u.vp = Math.min(st.speed, u.vp + 3.4 * TICK); u.ht = Math.min(1, (u.ht || 0) + TICK / 1.5); u.x = clamp(u.x + u.vp * TICK, 1, this.n - 1); u.dir = turn(u.dir, Math.PI / 2, 0.3); u.mv = 1; if (u.ht >= 1) this.quitte(u); return true; }
      case 4: { u.gi = -1; u.ht = Math.min(1, u.ht + TICK / 2); if (u.ht >= 1) this.quitte(u); return true; }
      case 5: { if (veut) { this.quitte(u); return false; } const d = MM.hypot(X + T.ouest - u.x, zp - u.z); u.ht = Math.min(1, d / Math.max(2, u.df)); if (this.verse(u, X + T.ouest, zp, st.speed * Math.min(1, 0.35 + d / 12))) { u.ph = 6; u.ht = 0; u.vp = st.speed * 0.35; u.gi = this.placeTarmac(b, u); this.ev.push({ k: 'touche', o: u.o, x: u.x, z: u.z }); } return true; }
      case 6: { u.vp = Math.max(0.9, u.vp - 1.1 * TICK); if (this.verse(u, X + 1.2, zp, u.vp)) { u.ph = 7; u.et = 0; } return true; }
      case 7: { if (veut) { u.ph = vertical(u) ? 4 : 1; u.et = 0; return true; } const q = u.gi < 0 ? T.porte : T.places[u.gi]; if (!u.et) { if (this.verse(u, X + q[0], zp, 1.9)) u.et = 1; } else if (this.verse(u, X + q[0], b.z + q[1], 1.5)) { u.dir = u.gi < 0 ? 0 : turn(u.dir, 0, 0.09); if (MM.cos(u.dir) > 0.999) { u.dir = 0; u.ph = 0; if (o.k === 'gare') this.set(u, { k: 'idle' }); } } return true; }
      case 8: { if (veut) { u.ph = 4; return true; } u.ht = Math.max(0, u.ht - TICK / 1.8); u.dir = turn(u.dir, 0, 0.06); if (!u.ht) { u.dir = 0; u.ph = 0; if (o.k === 'gare') this.set(u, { k: 'idle' }); this.ev.push({ k: 'touche', o: u.o, x: u.x, z: u.z }); } return true; }
    } return true;
  },
  quitte(u) { u.gar = 0; u.ph = 0; u.ht = 1; u.gi = -1; u.path = null; u.tv = 0; u.base = 0; },
  approcheBase(u, o, st) {
    const b = this.blds.get(o.id); if (!b || b.t !== 'aerodrome' || b.o !== u.o || b.p < 1) { this.set(u, { k: 'idle' }); return false; } u.act = 0; u.sol = 0; u.base = 0; const T = TARMAC;
    if (vertical(u)) { if (o.gi === undefined) { o.gi = this.placeTarmac(b, u); if (o.gi >= 0) for (const q of this.units.values()) if (q !== u && q.ord.k === 'gare' && q.ord.id === b.id && q.ord.gi === o.gi && vertical(q)) { o.gi = -1; break; } } const q = o.gi < 0 ? T.porte : T.places[o.gi], d = MM.hypot(b.x + q[0] - u.x, b.z + q[1] - u.z); if (this.verse(u, b.x + q[0], b.z + q[1], st.speed * Math.min(1, 0.3 + d / 5))) { u.gar = b.id; u.ph = 8; u.ht = 1; u.gi = o.gi; } return true; }
    if (o.ax === undefined) { o.ax = Math.max(2, b.x - 10); o.az = b.z + T.piste; } if (this.verse(u, o.ax, o.az, st.speed, 0.4)) { if (this.t < (b.pi || 0)) { o.ax = undefined; return true; } b.pi = this.t + 1.6; u.gar = b.id; u.ph = 5; u.ht = 1; u.gi = -1; u.df = MM.hypot(b.x + T.ouest - u.x, 0) * 0.85; } return true;
  },
  /* ---------- ponts des navires ---------- */
  capPont(v) { return !(this.o.v >= V_BASES) || !v.u ? 0 : v.t === 'porteavions' ? 8 : UD(v).helo || 0; },
  admet(v, u) { return (PONT_ADMET[v.t] || []).includes(u.t) && u.e > 6 && u.o === v.o; },
  prisPont(v) { let n = v.pont ? v.pont.length : 0; for (const u of this.units.values()) if (u.base === v.id && (UNITS[u.t].pont || u.ord.k === 'apponte')) n++; return n; }, // les avions embarqués gardent leur place pendant le vol
  pret(j) { return !(j.rt > 0) && j.hp >= this.maxHp(j) * 0.98; },
  aBordDe(v, u) { const pris = new Set(v.pont.map((j) => j.pl)); let k = 0; while (pris.has(k)) k++; this.units.delete(u.id); u.pl = k; u.base = v.id; u.gar = 0; u.ord = { k: 'idle' }; u.next = null; u.path = null; u.act = 0; u.tv = 0; v.pont.push(u); },
  tickPont19(v) {
    const p = this.players[v.o], cap = this.capPont(v), nb = UNITS[v.t].nb || 0; if (!v.pont) { v.pont = []; for (let i = 0; i < nb; i++) this.aBordDe(v, this.addUnit('avionpont', v.o, v.x, v.z)); }
    const P = v.pont, Q = v.lq || (v.lq = []); for (const j of P) { const mx = this.maxHp(j); if (j.hp < mx) { if (j.hp < mx * 0.9) j.rep = 1; j.hp = Math.min(mx, j.hp + (mx * TICK) / 25); if (j.hp >= mx && j.rep) { j.rep = 0; this.ev.push({ k: 'repare', o: v.o, t: j.t, e: j.e, x: v.x, z: v.z }); } } if (j.rt > 0) j.rt -= TICK; } if (v.cat > 0) v.cat -= TICK;
    const f = v.fq && v.fq[0]; if (f) { // atelier du bord
      v.block = f.t >= f.T - TICK && p.pop + (UNITS[f.id].pop ?? 1) > Math.min(p.cap, this.popMax()) ? 1 : 0; if (!v.block) f.t += TICK * p.mods.train;
      if (f.t >= f.T && this.prisPont(v) < cap) { v.fq.shift(); const u = this.addUnit(f.id, v.o, v.x, v.z); this.aBordDe(v, u); this.ev.push({ k: 'trained', o: v.o, t: f.id, x: v.x, z: v.z, id: u.id }); }
    }
    const prets = () => P.filter((j) => UNITS[j.t].pont && this.pret(j) && !Q.some((q) => q.id === j.id));
    if ((this.tickN + v.id) % 20 === 0) {
      if (p.ai && nb && P.filter((j) => UNITS[j.t].pont).length + this.avionsEnVol(v).length < nb) { v.neuf = (v.neuf || 0) + 1; const c = this.cost(p, 'u', 'avionpont'); if (v.neuf >= UNITS.avionpont.time && this.prisPont(v) < cap && this.can(p, c)) { this.pay(p, c); v.neuf = 0; this.aBordDe(v, this.addUnit('avionpont', v.o, v.x, v.z)); } } else v.neuf = 0;
      for (const j of prets()) if (j.ci) { const e = this.get(j.ci); if (e && e.hp > 0 && this.foe(e.o, v.o) && !this.cachee(e, v.o) && MM.hypot(e.x - v.x, e.z - v.z) <= this.rayonPont()) Q.push({ id: j.id, ord: { k: 'atk', id: e.id } }); else j.ci = 0; } // réarmé, il repart sur sa cible
      if (!Q.length && !(v.calme > this.t)) { const L = prets(); if (L.length) { L[0].x = v.x; L[0].z = v.z; const e = this.findEnemy(L[0], 16, UD(L[0])); if (e && e.u) for (const j of L) Q.push({ id: j.id, ord: { k: 'atk', id: e.id } }); } } // défense du navire
    }
    if (v.ms) { const m = v.ms, L = prets(); v.ms = null; for (const j of L) Q.push({ id: j.id, ord: m.k === 'atk' ? { k: 'atk', id: m.id } : { k: 'amove', x: m.x, z: m.z } }); }
    while (Q.length && !P.some((j) => j.id === Q[0].id)) Q.shift(); if (!Q.length) { if (v.ord.ap) this.set(v, { k: 'idle' }); v.nap = 0; return; }
    const i = P.findIndex((j) => j.id === Q[0].id), u = P[i], m = Q[0].ord, c = m.k === 'atk' ? this.get(m.id) : m; if (!c || (m.k === 'atk' && (c.hp <= 0 || !this.foe(c.o, v.o)))) { Q.shift(); return; }
    if (UNITS[u.t].pont && MM.hypot(c.x - v.x, c.z - v.z) > this.rayonPont()) { // trop loin pour revenir : le navire s'approche d'abord
      if (v.ord.k !== 'idle') return; const w = this.world, d0 = MM.hypot(c.x - v.x, c.z - v.z), q = (v.nap || 0) < 3 && w.versEau(c.x, c.z, w.nzoneAt(v.x, v.z), this.rayonPont() - 2); v.nap = (v.nap || 0) + 1;
      if (!q || MM.hypot(q[0] - v.x, q[1] - v.z) < 3 || MM.hypot(q[0] - c.x, q[1] - c.z) > d0) { this.ev.push({ k: 'portee', o: v.o, x: v.x, z: v.z }); v.lq = []; v.nap = 0; return; } this.set(v, { k: 'move', x: q[0], z: q[1], ap: 1 }); return;
    }
    if (v.ord.ap) this.set(v, { k: 'idle' }); if (v.cat > 0) return; Q.shift(); P.splice(i, 1); v.cat = 0.9; const l = vertical(u) ? 0 : 2; u.x = u.px = v.x + MM.sin(v.dir) * l; u.z = u.pz = v.z + MM.cos(v.dir) * l; u.dir = v.dir; u.tv = 0; u.mun = 8; u.cd = 0; u.vz = undefined; u.base = v.id; u.ci = UNITS[u.t].pont && m.k === 'atk' ? m.id : 0; u.pat = m.k !== 'atk' && !p.ai ? 1 : 0;
    this.units.set(u.id, u); this.set(u, { ...m }); this.ev.push({ k: 'envol', o: v.o, x: v.x, z: v.z, t: u.t });
  },
  appareils(v) { const L = []; for (const u of this.units.values()) if (u.base === v.id) L.push(u); return L; }, // partis de ce navire
  apponter(u, o, st) { const v = this.units.get(u.base); u.act = 0; if (!v || !this.admet(v, u)) { u.base = 0; return this.done(u); } const d = MM.hypot(v.x - u.x, v.z - u.z); if (d < 0.9) { if (v.pont.length >= this.capPont(v)) { this.ev.push({ k: 'pontplein', o: u.o, x: v.x, z: v.z }); u.base = 0; return this.done(u); } u.rt = 6; this.aBordDe(v, u); this.ev.push({ k: 'pose', o: u.o, x: v.x, z: v.z }); return; } u.path = [[v.x, v.z]]; u.path.ok = true; u.pi = 0; this.step(u, st.speed * (vertical(u) ? Math.min(1, 0.4 + d / 8) : 1)); },
  tickVol19(u) { // avion embarqué : huit missiles, puis retour à bord ; sans navire, il se pose sur un aérodrome
    u.tv = (u.tv || 0) + TICK; if (u.ord.k === 'gare') return false; let v = this.units.get(u.base);
    if (!v) { for (const q of this.units.values()) if (q.t === 'porteavions' && q.o === u.o && q.pont && this.prisPont(q) < this.capPont(q)) { v = q; u.base = q.id; break; } if (!v) { if (u.ord.k === 'idle' || u.ord.k === 'apponte' || !(u.mun > 0)) { const b = this.baseProche(u, 1e9); if (b) this.set(u, { k: 'gare', id: b.id }); else if (u.ord.k === 'apponte') this.set(u, { k: 'idle' }); } if (u.tv > 90 && u.ord.k !== 'gare') { this.kill(u, null); return true; } return false; } }
    if (u.ord.k !== 'apponte') { if (u.mun > 0 && (u.ord.k !== 'idle' ? u.tv < 80 : u.pat && u.tv < 60)) return false; /* envoyé vers un lieu, il y patrouille une minute au plus */ this.set(u, { k: 'apponte' }); } this.apponter(u, u.ord, this.stats(u)); return true;
  },
  tickBases(u) { // appelé à chaque pas pour chaque unité ; vrai si elle n'a rien d'autre à faire
    if (UD(u).cls === 'nav') { if (this.capPont(u)) this.tickPont19(u); return false; } if (UD(u).cls !== 'air') return false; if (this.tickTarmac(u, this.stats(u))) return true; if (UNITS[u.t].pont) return this.tickVol19(u); if (u.base) u.tv = (u.tv || 0) + TICK; return false;
  },
  /* ---------- missile de croisière des sous-marins (parties v >= V_CROIS) et des frégates (V_FREGATE) ---------- */
  fregate(u) { return u.t === 'vaisseau' && (this.o.v >= V_FREGATE || !!this.o.sq) && u.e > 6 && UD(u).proj === 'rocket'; }, // frégate multimission et navires du même rang ; l'Autriche n'a qu'un patrouilleur à canon
  croiseur(u) { return (this.o.v >= V_CROIS && !!UNITS[u.t].sm && UD(u).mis > 9) || this.fregate(u); }, // le U-14 autrichien n'a que son canon
  rayonCrois() { return this.rayonPont(); },
  croisiere(u, x, z, e) { // un missile vers un lieu ou une cible à terre ; u.cr : instant où le tube est rechargé
    if (!this.croiseur(u) || this.t < (u.cr || 0)) return 'no'; if (e) { x = e.x; z = e.z; } const L = MM.hypot(x - u.x, z - u.z); if (L > this.rayonCrois() || (!e && this.world.water[Math.floor(z) * this.n + Math.floor(x)])) return 'loin';
    if (!e) { let bd = 1.6; for (const b of this.blds.values()) { if (!this.foe(b.o, u.o)) continue; const d = MM.hypot(b.x - x, b.z - z) - b.s / 2; if (d < bd) { bd = d; e = b; } } if (e) { x = e.x; z = e.z; } } // tir au jugé : il frappe le bâtiment ennemi tout proche
    u.cr = this.t + CROIS.charge; const st = this.stats(u);
    this.shots.push({ id: this.nextId++, k: 'rocket', crois: 1, x: u.x, z: u.z, y: 0, tx: x, tz: z, tid: e ? e.id : 0, sid: u.id, so: u.o, sx: u.x, sz: u.z, t: 0, T: Math.max(1, L / CROIS.vitesse), atk: Math.round(st.atk * (UNITS[u.t].sm ? CROIS.force : CROIS.navire)), cls: 'nav', bonus: { bld: 1.6, arme: 'croisiere' }, splash: CROIS.zone }); this.ev.push({ k: 'shoot', p: 'rocket', x: u.x, z: u.z, tx: x, tz: z, y: 0.2, big: true, id: u.id, fl: 0 }); return 'ok';
  },
  /* ---------- l'avion de transport vient charger là où on le lui dit (parties v >= V_CROIS) ---------- */
  charger(v, x, z) { // il se pose au plus près du lieu touché et y attend ce que le joueur choisit d'embarquer ; renvoie 0, ou -1 sans terrain
    const s = this.world.proche(x, z, 14, (m) => this.degage((m % this.n) + 0.5, Math.floor(m / this.n) + 0.5, v.o)); if (!s) return -1; const o = { k: 'pose', x: s[0], z: s[1], fixe: 1 }, q = MM.hypot(s[0] - v.x, s[1] - v.z);
    if (v.sol && !v.gar && q < 2.5) { o.x = v.x; o.z = v.z; this.give(v, { k: 'idle' }); } else { if (q < 9 && !v.gar) { const a = q > 1 ? MM.atan2(v.x - s[0], v.z - s[1]) : v.dir + Math.PI; o.ax = clamp(s[0] + MM.sin(a) * 11, 2, this.n - 2); o.az = clamp(s[1] + MM.cos(a) * 11, 2, this.n - 2); } this.give(v, o); }
    return 0;
  },
  retient(v) { // prêt à partir, il laisse monter ceux qui sont au pied de la rampe, douze secondes au plus
    if (!(this.o.v >= V_CROIS)) return false; if (v.pa === undefined) v.pa = this.t; if (this.t - v.pa > 12 || this.charge(v) >= placesDe(v)) return false; for (const u of this.units.values()) if (u.ord.k === 'embarque' && u.ord.id === v.id && MM.hypot(u.x - v.x, u.z - v.z) < 7) return true; return false;
  },
  /* ---------- ordres ---------- */
  fabriquer(v, t) { const p = this.players[v.o]; if (!(PONT_FAIT[v.t] || []).includes(t) || !this.capPont(v)) return 'no'; const F = v.fq || (v.fq = []); if (F.length >= 5 || this.prisPont(v) + F.length >= this.capPont(v)) return 'no'; const c = this.cost(p, 'u', t); if (!this.can(p, c)) return 'res'; this.pay(p, c); F.push({ k: 'u', id: t, t: 0, T: UF(t, p.era, p.f).time, c, g: 0 }); return 'ok'; },
  ranger(us, e) { let n = 0; for (const u of us) { if (UD(u).cls !== 'air' || u.o !== e.o) continue; if (!e.u) { if (u.gar === e.id && u.ord.k === 'idle') continue; this.give(u, { k: 'gare', id: e.id }); n++; } else if (this.admet(e, u) && (u.base === e.id && UNITS[u.t].pont || this.prisPont(e) < this.capPont(e))) { u.base = e.id; u.ci = 0; this.give(u, { k: 'apponte' }); n++; } } return n; },
  lancer(v, ids, ord) { if (!v.pont) return 0; v.calme = this.t + 20; /* le joueur a choisi : les autres restent à bord */ const Q = v.lq || (v.lq = []); let n = 0; for (const i of ids) { const j = v.pont.find((q) => q.id === i); if (!j || !this.pret(j) || Q.some((q) => q.id === i)) continue; const o = { ...ord }; if (o.k !== 'atk' && ids.length > 1) { const a = n * 2.4, r = 0.9 * Math.sqrt(n); o.x = clamp(o.x + MM.sin(a) * r, 1, this.n - 1); o.z = clamp(o.z + MM.cos(a) * r, 1, this.n - 1); } Q.push({ id: i, ord: o }); n++; } return n; },
});
{ // rappel : les départs en attente sont annulés, tout ce qui vient de ce navire rentre
  const P = Sim.prototype, avant = P.rappel; P.rappel = function (v) { if (!this.capPont(v)) return avant.call(this, v); v.ms = null; v.lq = []; v.calme = this.t + 15; if (v.ord.ap) this.set(v, { k: 'idle' }); for (const j of v.pont || []) j.ci = 0; for (const u of this.appareils(v)) if (this.admet(v, u)) { u.ci = 0; this.give(u, { k: 'apponte' }); } };
}
{ const f = Sim.load; Sim.load = function (...a) { const S = f.apply(this, a); if (S && S.o.v < V_FREGATE) S.o.sq = 1; return S; }; } // sauvegardes solo
