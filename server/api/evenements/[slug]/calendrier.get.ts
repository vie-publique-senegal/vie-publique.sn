import { buildEventIcs, getSiteEvent } from '#shared/events';

/**
 * Fichier d'agenda (.ics) d'un événement du module Événements (`shared/events.ts`).
 * Ouvert par « Apple Calendar / Outlook » sur la page de l'événement : iOS propose
 * directement l'ajout au Calendrier, Android et les ordinateurs ouvrent leur agenda.
 */
export default defineEventHandler((event) => {
  const slug = getRouterParam(event, 'slug') ?? '';
  const siteEvent = getSiteEvent(slug);
  if (!siteEvent) {
    throw createError({ statusCode: 404, statusMessage: 'Événement introuvable' });
  }

  const siteUrl = (useRuntimeConfig().public.siteUrl as string) || 'https://www.vie-publique.sn';
  setResponseHeaders(event, {
    'content-type': 'text/calendar; charset=utf-8',
    'content-disposition': `attachment; filename="${siteEvent.slug}.ics"`,
    'cache-control': 'public, max-age=600',
    'x-robots-tag': 'noindex',
  });
  return buildEventIcs(siteEvent, siteUrl);
});
