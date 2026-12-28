/* European Empire — site autonome : installation depuis le navigateur, jeu hors connexion, sauvegarde durable.
   Ce fichier n'existe que dans la version du site ; il est ajouté par fabrique/faire.py après les scripts du jeu. */
'use strict';
{
  const posee = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const safariMac = !ios && /Macintosh/.test(navigator.userAgent) && /Safari\//.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Firefox/.test(navigator.userAgent);
  const accueil = G.home;
  G.home = function () { accueil.call(this); const b = $('m-i'); if (b && UI.inst) b.textContent = 'Installer le jeu sur cet appareil'; };
  const propose = (request) => { UI.inst = { s: 'available', d: { install: { request } } }; if (G.state === 'menu' && $('m-i')) G.home(); };
  const retire = () => { UI.inst = null; if (G.state === 'menu' && $('m-i')) G.home(); };
  if (!posee) {
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); propose(async () => { e.prompt(); await e.userChoice; retire(); }); });
    addEventListener('appinstalled', retire);
    if (ios || safariMac) propose(async () => {
      UI.modal('<h2>Installer le jeu</h2><p>' + (ios ? 'Touche le bouton Partager du navigateur, puis « Sur l’écran d’accueil ».' : 'Dans le menu Fichier de Safari, choisis « Ajouter au Dock ».') + '</p><button class="btn go">Compris</button>').querySelector('button').onclick = () => UI.close();
    });
  }
  /* la partie sauvegardée ne doit pas être effacée quand l'appareil manque de place */
  const debut = G.start; G.start = function () { try { navigator.storage?.persist?.().catch(() => {}); } catch (_) { /* facultatif */ } debut.call(this); };

  /* une nouvelle version, déjà téléchargée en entier, ne prend la place de l'ancienne qu'à l'accueil, jamais pendant une partie */
  if ('serviceWorker' in navigator) {
    const avant = !!navigator.serviceWorker.controller; let relance = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (avant && !relance && G.state !== 'play') { relance = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => {
      const passe = () => { if (r.waiting && avant && G.state !== 'play') r.waiting.postMessage('passe'); };
      passe(); r.addEventListener('updatefound', () => { const n = r.installing; if (n) n.addEventListener('statechange', () => { if (n.state === 'installed') passe(); }); });
      const menu = G.menu; G.menu = function () { menu.call(this); passe(); };
    }).catch((e) => console.warn('hors connexion indisponible', e));
  }
}
