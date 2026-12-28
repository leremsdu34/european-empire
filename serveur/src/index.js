/* European Empire — relais des parties en ligne.
   Une salle par partie : chaque joueur y publie son état, le relais le transmet aux autres. Rien n'est enregistré :
   la partie se calcule sur les appareils des joueurs, et tout disparaît quand la salle se vide. */
import { DurableObject } from 'cloudflare:workers';

const PLACES = 10, MESSAGE = 16384, ETAT = 8192, PAR_SECONDE = 30, SILENCE = 90000;
const CLE = /^[A-Za-z][A-Za-z0-9]{0,11}$/, SALLE = /^\/salle\/([a-z0-9-]{4,20})$/, JETON = /^[a-z0-9]{20}$/;

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = SALLE.exec(u.pathname);
    if (!m) return new Response('European Empire : le relais des parties fonctionne.', { status: u.pathname === '/' ? 200 : 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('WebSocket attendu', { status: 426 });
    if (!env.ORIGINES.split(' ').includes(req.headers.get('Origin'))) return new Response('Site non autorisé', { status: 403 });
    if (!JETON.test(u.searchParams.get('j') || '')) return new Response('Jeton invalide', { status: 400 });
    return env.SALLES.get(env.SALLES.idFromName(m[1])).fetch(req);
  },
};

export class Salle extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.etats = new Map(); this.debit = new Map(); this.vus = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // entretien du lien sans réveiller la salle
    for (const ws of ctx.getWebSockets()) this.dit(ws, { k: 'encore' }); // réveil après une sieste : chacun redonne son état
  }
  dit(ws, o) { try { ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (_) { /* lien déjà fermé */ } }
  id(ws) { return (ws.deserializeAttachment() || {}).id; }
  ouverts() { return this.ctx.getWebSockets().filter((w) => w.readyState === 1 && !(w.deserializeAttachment() || {}).parti); }
  autres(ws, o) { const t = JSON.stringify(o); for (const w of this.ouverts()) if (w !== ws) this.dit(w, t); }
  sort(ws, code, mot) { // annonce le départ une seule fois
    const a = ws.deserializeAttachment() || {}; if (!a.parti) { ws.serializeAttachment({ ...a, parti: 1 }); this.etats.delete(a.id); this.debit.delete(a.id); this.vus.delete(a.id); this.autres(ws, { k: 'part', p: a.id }); }
    try { ws.close(code, mot); } catch (_) { /* déjà fermé */ }
  }
  balaie() { // liens morts sans avoir prévenu
    const t = Date.now(); for (const w of this.ouverts()) { const a = w.deserializeAttachment(), p = this.ctx.getWebSocketAutoResponseTimestamp(w); if (t - Math.max(a.t, this.vus.get(a.id) || 0, p ? p.getTime() : 0) > SILENCE) this.sort(w, 4000, 'silence'); }
  }
  async fetch(req) {
    const jeton = new URL(req.url).searchParams.get('j'); this.balaie();
    for (const w of this.ouverts()) if (w.deserializeAttachment().jeton === jeton) this.sort(w, 4001, 'remplacé'); // le même onglet revient après une coupure
    const L = this.ouverts(); if (L.length >= PLACES) return new Response('Salle pleine', { status: 429 });
    const { 0: client, 1: ws } = new WebSocketPair(), id = crypto.randomUUID().replaceAll('-', '').slice(0, 16);
    this.ctx.acceptWebSocket(ws); ws.serializeAttachment({ id, jeton, t: Date.now() });
    this.dit(ws, { k: 'tous', moi: id, L: L.map((w) => this.id(w)).filter((i) => this.etats.has(i)).map((i) => [i, Object.fromEntries(this.etats.get(i))]) });
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, texte) {
    const a = ws.deserializeAttachment() || {}, t = Date.now(); if (a.parti) return;
    const d = this.debit.get(a.id) || { n: PAR_SECONDE * 2, t }; d.n = Math.min(PAR_SECONDE * 2, d.n + ((t - d.t) / 1000) * PAR_SECONDE) - 1; d.t = t; this.debit.set(a.id, d); if (d.n < 0) return this.sort(ws, 4008, 'trop de messages');
    if (typeof texte !== 'string' || texte.length > MESSAGE) return this.sort(ws, 4009, 'message trop long'); let m; try { m = JSON.parse(texte); } catch (_) { return this.sort(ws, 4007, 'message illisible'); }
    if (!m || typeof m.d !== 'object' || !m.d || Array.isArray(m.d) || (m.k !== 'plein' && m.k !== 'plus') || !Object.keys(m.d).every((c) => CLE.test(c))) return this.sort(ws, 4007, 'message illisible');
    this.vus.set(a.id, t); let e = this.etats.get(a.id); if (!e && m.k === 'plus') return this.dit(ws, { k: 'encore' });
    if (m.k === 'plein') this.etats.set(a.id, (e = new Map())); for (const c in m.d) if (m.d[c] === null) e.delete(c); else e.set(c, m.d[c]);
    if (e.size > 24 || JSON.stringify([...e]).length > ETAT) return this.sort(ws, 4009, 'état trop long');
    this.autres(ws, { k: m.k, p: a.id, d: m.d });
  }
  webSocketClose(ws) { this.sort(ws, 1000, ''); }
  webSocketError(ws) { this.sort(ws, 1011, ''); }
}
