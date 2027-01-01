/* European Empire — menu de construction : une icône par famille (mines, pétrole, électricité), le bâtiment se choisit ensuite ; tour des inactifs (villageois, mines vides, champs sans villageois). Affichage seulement, aucune règle ici. À charger après toutes les autres vues, avant main. */
'use strict';
const FAMILLES = [
  { k: 'mines', nom: () => 'Mines', desc: 'Toutes les mines et le dépôt de minerai. Touche pour choisir.', de: (t, p) => ['comptoir', 'mineor', 'minepierre', 'minefer', 'mineuranium'].includes(t) || (t === 'houillere' && p.era <= CLE_FIN.charbon) },
  { k: 'petrole', nom: () => 'Pétrole', desc: 'Prospection, forages et raffinerie. Touche pour choisir.', de: (t, p) => ['sonde', 'derrick', 'raffinerie', 'plateforme'].includes(t) || (t === 'houillere' && p.era > CLE_FIN.charbon) },
  { k: 'elec', nom: (p) => (p.era < 6 ? 'Énergie' : 'Électricité'), desc: 'Roues, moulins et centrales. Touche pour choisir.', de: (t) => ['roue', 'moulin', 'solaire', 'centrale'].includes(t) },
];
{
  const U = UI, avant = { actions: U.actions, setSel: U.setSel };
  Object.assign(U, {
    fam: '', famT: 0,
    ouvre(k) { this.fam = k; this.famT = this.tab; Snd.play('tap'); this.sig = ''; $('cmd').scrollLeft = 0; this.panel(); },
    setSel(ids) { this.fam = ''; return avant.setSel.call(this, ids); },
    actions(E) {
      const a = avant.actions.call(this, E), S = this.S, p = this.me, e = E[0]; if (!e || e.o !== S.human) return a;
      if (!e.u) { if (e.t === 'champ' && e.p >= 1 && E.every((b) => b.t === 'champ') && E.some((b) => this.champVide(b))) a.unshift({ id: 'cult', img: G.R.icons.u_colon, label: 'Cultiver', hot: true, name: 'Envoyer un villageois', desc: 'Le villageois le plus proche vient cultiver ce champ, d’abord ceux qui n’ont rien à faire.', fn: () => this.cultive(E) }); return a; }
      if (!E.every((u) => u.o !== S.human || u.t === 'colon')) return a; if (this.famT !== this.tab) this.fam = '';
      const type = (q) => (q.id === 'sonde' ? 'sonde' : q.id[0] === 'b' ? q.id.slice(1) : ''), out = [];
      for (const F of FAMILLES) {
        const L = a.filter((q) => F.de(type(q), p)); if (L.length < 2) { if (this.fam === F.k) this.fam = ''; continue; }
        if (this.fam === F.k) return [{ id: 'retour', svg: 'retour', label: 'Retour', name: 'Retour', desc: 'Revient à tous les bâtiments.', fn: () => this.ouvre('') }, ...L.map((q) => ({ ...q, fn: () => { q.fn(); if (this.mode) this.fam = ''; } }))];
        const img = (L.find((q) => q.img && !q.off) || L.find((q) => q.img) || {}).img, nom = F.nom(p); // le prix se voit en ouvrant la famille
        a.splice(a.indexOf(L[0]), 1, { id: 'fam' + nom + L.length + L.filter((q) => !q.off).length, img, svg: 'petrole', label: nom + ' ›', nb: L.length, on: L.some((q) => q.on), name: nom, desc: F.desc, fn: () => this.ouvre(F.k) }); for (const q of L.slice(1)) a.splice(a.indexOf(q), 1);
      }
      return a;
    },
    /* ---------- inactifs ---------- */
    champVide(b) { const u = this.S.units.get(b.w); return b.t === 'champ' && b.p >= 1 && !(u && u.ord.k === 'farm' && u.ord.id === b.id); },
    inactifs() { // villageois et bateaux sans ordre, puis mines vides, puis champs sans villageois
      const S = this.S, h = S.human, V = [], M = [], C = []; for (const u of S.units.values()) if (u.o === h && u.ord.k === 'idle' && ['colon', 'pecheur', 'marchand', 'abatteuse'].includes(u.t)) V.push(u);
      for (const b of S.blds.values()) if (b.o === h && b.p >= 1) { if (b.t === 'champ') { if (this.champVide(b)) C.push(b); } else if (S.petr && S.garnison(b) && !S.mineurs(b) && !S.enRoute(b)) M.push(b); } return [...V, ...M, ...C];
    },
    inactifSuivant() {
      const L = this.inactifs(); if (!L.length) return this.toast('Tous tes villageois travaillent, aucune mine ni aucun champ à l’arrêt'); const i = this.sel.size === 1 ? L.findIndex((e) => this.sel.has(e.id)) : -1, e = L[(i + 1) % L.length]; this.setSel([e.id]); G.look(e.x, e.z);
    },
    cultive(E) {
      const S = this.S, pris = new Set(); let n = 0; for (const b of E.filter((q) => this.champVide(q))) { let v = null, bd = 1e9; for (const u of S.units.values()) if (u.o === S.human && u.t === 'colon' && !pris.has(u.id) && (u.ord.k === 'idle' || u.ord.k === 'gather')) { const d = Math.hypot(u.x - b.x, u.z - b.z) + (u.ord.k === 'idle' ? 0 : 40); if (d < bd) { bd = d; v = u; } } if (!v) break; pris.add(v.id); G.fait('cultiver', [v.id], b.id); n++; }
      if (n) { Snd.play('order'); this.toast(n > 1 ? n + ' villageois partent aux champs' : 'Un villageois part au champ', 'non'); } else { Snd.play('no'); this.toast('Aucun villageois disponible', 'bad'); } this.sig = ''; this.panel();
    },
  });
}
