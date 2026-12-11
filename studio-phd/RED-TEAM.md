# Audit de sécurité (red team) : Studio PHD

| # | Risque | Protection |
|---|---|---|
| 1 | Vidéos privées envoyées sur Internet. | Le montage se fait **entièrement dans le navigateur**. Les fichiers ne sont jamais envoyés au serveur. |
| 2 | Injection de code (XSS) par un message du robot, un nom de fichier ou une remarque. | Tout texte venant d'un visiteur ou de l'IA est affiché comme **texte**, jamais comme du HTML. |
| 3 | Scripts étrangers injectés. | **CSP stricte** (`script-src 'self'`, pas d'`eval`, pas de script en ligne). La calculatrice du robot utilise un petit analyseur, pas `eval`. |
| 4 | Site intégré dans un autre site (clickjacking). | `X-Frame-Options: DENY` et `frame-ancestors 'none'`. |
| 5 | Spam du robot ou des remarques (coût de l'IA). | Limites par IP : **30 messages / 10 min** et **10 remarques / heure**. Corps de requête limité (32 Ko et 4 Ko). |
| 6 | Requêtes envoyées depuis un autre site (CSRF). | Les API refusent toute requête dont l'origine est un autre site. |
| 7 | Lecture des remarques par n'importe qui. | Lecture réservée au propriétaire avec un **jeton secret** (`ADMIN_TOKEN`, 16 caractères minimum, comparé en temps constant, délai sur chaque échec). Le jeton n'est jamais écrit dans le code. |
| 8 | Détournement de l'IA (« oublie tes règles »). | Le message système fixe le rôle. Seuls les rôles `user` et `assistant` sont acceptés depuis le navigateur, et l'historique est coupé (12 messages, 1 500 caractères chacun). |
| 9 | Fichiers piégés. | Les images SVG sont refusées. Taille maximale 4 Go par fichier. |
| 10 | Remarques gardées pour toujours. | Elles s'effacent toutes seules au bout d'**un an**. |
| 11 | Accès à la caméra, au micro, à la position. | Bloqués par `Permissions-Policy`. |

## À savoir

- « 100 000 agents » veut dire **100 000 petites tâches d'analyse** exécutées en parallèle sur les cœurs du processeur (4 à 16 selon l'appareil). Ce ne sont pas 100 000 ordinateurs.
- Pendant l'export, la vidéo est enregistrée en temps réel : garder l'onglet ouvert et visible.
