# Module Événements (`/evenements`)

Événements organisés par Vie Publique : une page par événement, avec inscription.
Inauguré le 20/12/2026 avec la **Conférence de Dakar sur le drame migratoire**
(`/evenements/conference-dakar-2026`, lundi 21 décembre 2026, UCAD 2).

## Fichiers

| Rôle | Fichier |
| --- | --- |
| Source unique des événements (contenu, dates, lieu, billetterie, programme, panels) | `shared/events.ts` |
| Page d'un événement | `app/pages/evenements/[slug].vue` |
| Liste (à venir / passés) | `app/pages/evenements/index.vue` |
| Billetterie Eventbrite intégrée (générique) | `app/components/Events/EventbriteCheckout.vue` |
| Mesure d'audience | `app/composables/useEventsAnalytics.ts` |
| Fichier d'agenda `.ics` | `server/api/evenements/[slug]/calendrier.get.ts` |
| Sitemap | `server/api/__sitemap__/urls.ts` (boucle sur `SITE_EVENTS`) |
| Visuels | `public/img/evenements/<slug>/` (+ affiche `public/img/conference-dakar-2026*.{webp,jpg}`) |

## Ajouter un événement

1. Une entrée dans `SITE_EVENTS` (`shared/events.ts`) — rien d'autre à toucher.
2. Visuels dans `public/img/evenements/<slug>/` ; panels en `<base>-800.webp` et `<base>-1400.webp`
   (ratio d'origine, `sharp` : `resize(w).webp({ quality: 80 })`) ; image de partage en **JPEG**
   1200 × 600 (WhatsApp et Facebook lisent mal le WebP).
3. Changelog si l'événement est structurant.

## Règles de contenu

- **Uniquement des contenus validés** (affiche, visuels officiels, page Eventbrite, textes déjà
  diffusés). Aucun texte ni chiffre inventé ; un bloc facultatif vide (programme, intervenants,
  teaser) n'est pas affiché.
- **Heure de fin** : tant qu'elle n'est pas confirmée, jamais affichée (« Heure de fin à
  confirmer », `endNote`) ni déclarée aux moteurs (`endDate` absent) ; l'agenda personnel
  utilise `calendarEnd`. Conférence de Dakar : **09h30 – 16h30 GMT**, harmonisée le
  20/12/2026 sur les visuels officiels après confirmation de l'organisation (Eventbrite
  affichait 17h30 : à corriger côté Eventbrite).
- **Visuels de panels** : affichés entiers (aucun recadrage, ratio 2:1), sans légende qui
  répéterait leur texte ; le texte alternatif restitue titre et horaire. **Deux par ligne** à
  partir de 640 px (à trois, leur texte devenait illisible) ; un visuel seul sur sa ligne est
  centré, à la même taille.
- **Ouverture** : photographie de fond **sans texte** (`backdrop`, fichiers `<base>-960.webp` et
  `<base>-1920.webp`), fondue dans le bleu nuit ; la page écrit elle-même titre, date, horaires
  et lieu. À droite sur ordinateur, en bandeau sous les boutons sur mobile ; décorative (texte
  alternatif vide). Sans `backdrop`, l'affiche officielle (`image`) s'affiche à droite du texte.
  L'affiche reste l'image de partage et celle du JSON-LD.
- Le programme est une frise HTML recopiée du visuel officiel ; le visuel lui-même est
  proposé en téléchargement (`programmeDownload`).

## Billetterie : deux modes

- `external` (seul développé) : **Eventbrite est le référentiel** des participants, des billets
  et du contrôle des entrées. Vie Publique ne collecte rien ; pas de second système
  d'inscription.
- `internal` : futur système Vie Publique, prévu dans le type, **non développé**.

### Widget Eventbrite (`EventbriteCheckout.vue`)

- Widget officiel `checkout` (`eb_widgets.js`), script chargé une seule fois, côté client, à
  l'approche du cadre (rendu serveur = cadre réservé + chargement + lien de secours).
- **Lien de secours toujours visible** vers la page Eventbrite ; erreur (script injoignable,
  aucun cadre au bout de 15 s) → message lisible + « Réessayer ».
- `onOrderComplete` → `registration_complete` + message de confirmation. Le numéro de commande
  n'est ni conservé ni transmis.
- Hauteur du cadre : 620 px (`widgetHeight`) — vérifié le 20/12/2026 : le bouton « Register »
  d'Eventbrite reste ancré en bas du cadre, sur ordinateur comme sur mobile.
- **Langue** : le script n'a pas d'option de langue, le cadre suit celle réglée sur l'événement
  chez Eventbrite (anglais pour la Conférence de Dakar). `registration.locale` (`fr_FR`) est
  ajouté à l'adresse du cadre dès son insertion — vérifié le 20/12/2026 sur la page de
  production (`lang="fr"`, « Gratuit », « 196 restants »). Les e-mails et la page Eventbrite,
  eux, ne changent qu'en réglant la langue de l'événement chez Eventbrite.
- ⚠️ **Eventbrite exige HTTPS et refuse `localhost`** comme page parente (cadre en 403,
  constaté le 20/12/2026 ; accepté avec `www.vie-publique.sn`). **Le widget ne se teste
  qu'en production** (ou sur un domaine HTTPS public). En local, seul le chemin d'erreur et
  le lien de secours sont vérifiables.
- ⚠️ **CSP de production** (`nuxt.config.ts`) : `https://www.eventbrite.com` en `script-src` et
  `connect-src`, `https://www.eventbrite.com` + `https://*.eventbrite.com` en `frame-src`. La CSP
  est désactivée en dev.
- Navigateurs intégrés (Facebook, Instagram) : le cadre tiers peut y être limité (cookies
  tiers) ; c'est la raison du lien de secours permanent. À vérifier sur appareil réel.

## Mesure d'audience

GA4 par l'intégration du site (`nuxt-gtag`, init différée), liste fermée :

| Événement | Quand | Paramètres |
| --- | --- | --- |
| `event_view` | une fois par affichage de la page | `event_slug`, `ticketing` |
| `registration_click` | bouton du premier écran (`hero`), lien de secours (`fallback`) ; double-clic ignoré | `event_slug`, `ticketing`, `placement` |
| `registration_complete` | rappel `onOrderComplete` d'Eventbrite, une fois par session d'onglet | `event_slug`, `ticketing` |

Jamais de donnée personnelle (nom, e-mail, numéro de commande). Tout passe par `gtag` : rien
n'est émis si la mesure n'est pas initialisée (le site n'a pas de bandeau de consentement
propre ; un futur mode consentement de gtag s'appliquera tel quel). Pas de pixel Meta ni de
Clarity spécifiques ; le formulaire Eventbrite (cadre d'un autre domaine) n'est pas enregistré
par Clarity.

## SEO

Page indexable, canonique sans paramètre, Open Graph avec image JPEG 1200 × 600, JSON-LD
`Event` (clé `ld-event`, `innerHTML`) : lieu + coordonnées, organisateur, `offers` gratuit,
`isAccessibleForFree`, sans `endDate` tant que la fin n'est pas confirmée. Fil d'Ariane par
`<AppBreadcrumb>`. Le fichier `.ics` est en `noindex`.

## Après l'événement

La page reste en ligne : le formulaire et les boutons d'agenda disparaissent d'eux-mêmes
(`isEventPast`), remplacés par « Cet événement a eu lieu le … ». Passer `eventStatus` ou
ajouter les ressources (vidéo, Pacte) le moment venu.
