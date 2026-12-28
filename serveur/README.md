# European Empire, relais des parties en ligne

Petit serveur (Cloudflare Workers et Durable Objects, offre gratuite) qui transmet les ordres entre les joueurs d'une même partie. Il n'enregistre rien. Cloudflare le redéploie à chaque envoi sur `main`, d'après `wrangler.jsonc` à la racine.
