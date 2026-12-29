/* European Empire — villageois rattachés aux fermes : trois au plus par champ. Ils y restent, visibles, et la récolte part au grenier sans aller-retour.
   b.eq : numéros des villageois rattachés ; b.w en désigne toujours un qui travaille là, ou personne.
   Actif dans les parties v >= V_FERMES ; une partie solo plus ancienne le reçoit quand on la reprend (o.sf). À charger après mineurs, avant ai. */
'use strict';
const V_FERMES = 32, PLACES_CHAMP = 3, SUR_PLACE = 0.75; // rendement d'un villageois rattaché : ce qu'il donnait une fois ses trajets comptés
BUILDINGS.champ.desc = 'Source de vivres. Jusqu’à ' + PLACES_CHAMP + ' villageois s’y rattachent et y restent, sans aller-retour au grenier. Se resème tout seul.';
{
  const P = Sim.prototype, avant = {}; for (const k of ['farm', 'afterBuild']) avant[k] = P[k];
  Object.defineProperty(P, 'fermes', { get() { return this.o.v >= V_FERMES || !!this.o.sf; } });
  Object.assign(P, {
    auChamp(b, u) { return !!u && u.o === b.o && u.ord.k === 'farm' && u.ord.id === b.id; },
    paysans(b) { // villageois rattachés à ce champ, présents ou en chemin
      const L = b.eq || (b.w ? [b.w] : []), r = []; for (const i of L) if (this.auChamp(b, this.units.get(i))) r.push(i); return r;
    },
    placesChamp(b) { return Math.max(0, PLACES_CHAMP - this.paysans(b).length); },
    farm(u, o, st) {
      if (!this.fermes) return avant.farm.call(this, u, o, st); const p = this.players[u.o]; let b = this.blds.get(o.id);
      if (u.carry > 0 && u.ct !== 'food') { u.ret = 1; } if (u.ret && !(u.ct === 'food' && b)) return this.returning(u, st); u.ret = 0; // il dépose d'abord ce qu'il portait
      let L = b && b.p >= 1 && b.o === u.o && b.t === 'champ' ? this.paysans(b) : null;
      if (!L || !(b.eq && b.eq.includes(u.id) && b.eq.length === L.length)) {
        if (L && this.rattache(u, b)) L = b.eq;
        else { let c = null, bd = 1e9; for (const f of this.blds.values()) if (f.t === 'champ' && f.o === u.o && f.p >= 1) { const q = MM.hypot(f.x - u.x, f.z - u.z); if (q >= 15) continue; const n = this.paysans(f).filter((i) => i !== u.id).length; if (n < PLACES_CHAMP && q + n * 100 < bd) { bd = q + n * 100; c = f; } } if (!c) { this.set(u, { k: 'gather', id: 0, kind: 'berry' }); return; } o.id = c.id; o.gx = 0; b = c; this.rattache(u, b); L = b.eq; }
      }
      b.w = L[0]; const k = L.indexOf(u.id), larg = 2.2 / L.length;
      if (!o.gx || o.nb !== L.length || (u.act && this.rng.next() < 0.006)) { o.nb = L.length; o.gx = b.i + 0.4 + larg * k + this.rng.range(0.1, larg - 0.1); o.gz = b.j + this.rng.range(0.5, 2.5); u.path = null; u.act = 0; } // chacun sa bande de terre
      if (MM.hypot(o.gx - u.x, o.gz - u.z) < 0.35) {
        u.act = 1; u.path = null; if (b.food <= 0) { const c = Math.round(BUILDINGS.champ.cost.wood * 0.8); if (p.wood < c) { u.act = 0; return; } p.wood -= c; b.food = BUILDINGS.champ.food + p.mods.farmFood; }
        const a = Math.min(b.food, FARM_RATE * SUR_PLACE * p.mods.g_food * TICK); this.take(u, 'food', a); b.food -= a; if (u.carry >= 10) this.deposit(u); return;
      }
      u.act = 0; if (!u.path) { this.goto(u, [Math.floor(o.gx), Math.floor(o.gz), Math.floor(o.gx), Math.floor(o.gz)], 0); u.path.push([o.gx, o.gz]); } if (this.step(u, st.speed)) { u.path = null; o.gx = u.x; o.gz = u.z; if (this.dist(u, b) > 0.5) o.gx = 0; }
    },
    rattache(u, b) { const L = this.paysans(b).filter((i) => i !== u.id); if (L.length >= PLACES_CHAMP) return false; L.push(u.id); b.eq = L; b.w = L[0]; return true; },
    appelleChamp(b, k) { // les plus proches viennent : d'abord ceux qui n'ont rien à faire
      const n = Math.min(k, this.placesChamp(b)), L = [...this.units.values()].filter((u) => u.o === b.o && u.t === 'colon' && ['idle', 'gather'].includes(u.ord.k)).map((u) => [MM.hypot(u.x - b.x, u.z - b.z) + (u.ord.k === 'idle' ? 0 : 40) + (u.ret || u.carry > 4 ? 8 : 0), u]).sort((a, c) => a[0] - c[0] || a[1].id - c[1].id).slice(0, n).map((q) => q[1]); this.envoieChamp(L, b); return L.length;
    },
    envoieChamp(us, b) { // les premiers dans ce champ, les autres dans les champs voisins
      let n = this.placesChamp(b); for (const u of us) { if (this.auChamp(b, u)) continue; const ici = n > 0; if (ici) n--; this.give(u, { k: 'farm', id: ici ? b.id : 0 }); if (ici) this.rattache(u, b); }
    },
    detache(b, k) { const L = this.paysans(b); let n = 0; while (L.length && n < k) { const u = this.units.get(L.pop()); if (u.carry > 0 && u.ct === 'food') this.deposit(u); this.give(u, { k: 'idle' }); n++; } b.eq = L; b.w = L[0] || 0; return n; },
    afterBuild(u, o, b) { // les bâtisseurs d'un champ s'y rattachent
      if (this.fermes && b && b.t === 'champ' && b.o === u.o && !o.back && !(u.next && u.next.length) && this.placesChamp(b) > 0) { this.set(u, { k: 'farm', id: b.id }); this.rattache(u, b); return; } return avant.afterBuild.call(this, u, o, b);
    },
  });
}
{ const f = Sim.load; Sim.load = function (...a) { const S = f.apply(this, a); if (S && S.o.v < V_FERMES) S.o.sf = 1; return S; }; } // sauvegardes solo
