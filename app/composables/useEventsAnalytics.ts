/**
 * Mesure d'audience du module Événements (GA4, par l'intégration du site : `nuxt-gtag`,
 * initialisation différée dans `app/plugins/analytics-idle.client.ts`).
 *
 * Règles :
 *  - liste FERMÉE d'événements ci-dessous ;
 *  - jamais de donnée personnelle : ni nom, ni e-mail, ni numéro de commande Eventbrite.
 *    Paramètres = identifiants techniques (slug de l'événement, prestataire, emplacement) ;
 *  - consentement : tout passe par `gtag` et par lui seul. Rien n'est envoyé si la mesure
 *    n'est pas initialisée (développement, GTAG_ID absent) : la file est abandonnée ;
 *  - pas de doublon : `event_view` une fois par affichage de page, `registration_complete`
 *    une fois par événement et par session d'onglet, `registration_click` anti-double-clic.
 */
export const EVENTS_ANALYTICS_EVENTS = [
  'event_view',
  'registration_click',
  'registration_complete',
] as const;
export type EventsAnalyticsEvent = (typeof EVENTS_ANALYTICS_EVENTS)[number];

type Params = Record<string, string | number | boolean>;

/**
 * File d'attente : gtag n'est initialisé qu'à la première interaction ou au repos du
 * navigateur (3,5 s au plus). Un événement émis avant serait perdu : on le garde jusqu'à
 * l'initialisation, ou on l'abandonne si la mesure ne démarre pas.
 */
const pending: [EventsAnalyticsEvent, Params][] = [];
let flushTimer: ReturnType<typeof setInterval> | undefined;
const QUEUE_MAX = 20;
const QUEUE_GIVE_UP_MS = 20_000;
const CLICK_DEBOUNCE_MS = 1500;
let lastClickAt = 0;

export function useEventsAnalytics(slug: string) {
  const { gtag } = useGtag();
  const ready = () => Array.isArray((window as unknown as { dataLayer?: unknown[] }).dataLayer);

  const flush = () => {
    if (!ready()) return false;
    for (const [name, params] of pending.splice(0)) gtag('event', name, params);
    return true;
  };

  const track = (name: EventsAnalyticsEvent, params: Params = {}) => {
    if (!import.meta.client) return;
    const payload = { event_slug: slug, ...params };
    if (ready()) {
      flush();
      gtag('event', name, payload);
      return;
    }
    if (pending.length < QUEUE_MAX) pending.push([name, payload]);
    if (flushTimer) return;
    const started = Date.now();
    flushTimer = setInterval(() => {
      if (flush() || Date.now() - started > QUEUE_GIVE_UP_MS) {
        clearInterval(flushTimer);
        flushTimer = undefined;
        pending.length = 0;
      }
    }, 400);
  };

  /** Une fois par affichage de la page (appelé dans `onMounted`). */
  const trackView = (ticketing: string) => track('event_view', { ticketing });

  /** Clic sur un bouton d'inscription ; un double-clic ne compte qu'une fois. */
  const trackRegistrationClick = (placement: string, ticketing: string) => {
    const now = Date.now();
    if (now - lastClickAt < CLICK_DEBOUNCE_MS) return;
    lastClickAt = now;
    track('registration_click', { placement, ticketing });
  };

  /** Fin d'inscription confirmée par le prestataire : une fois par session d'onglet. */
  const trackRegistrationComplete = (ticketing: string) => {
    const key = `vp-event-registered:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // Stockage indisponible (navigation privée stricte) : on mesure quand même.
    }
    track('registration_complete', { ticketing });
  };

  return { trackView, trackRegistrationClick, trackRegistrationComplete };
}
