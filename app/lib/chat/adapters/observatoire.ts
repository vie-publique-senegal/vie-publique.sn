import { lireFluxSse } from '../sse';
import type { ChatAdapterFactory, ChatEvent, ChatSource } from '~~/types/chat';

/**
 * Adaptateur de l'assistant de l'Observatoire des migrations irrégulières.
 *
 * Contrairement à la variante `gemini` (API RAG appelée en direct), celle-ci passe par une
 * route du site, `/api/migrations/assistant` : c'est le serveur qui détient les règles et les
 * données vérifiées, le navigateur n'envoie que la question et le fil récent.
 *
 * L'historique vit ici, en mémoire, le temps de la page : rien n'est conservé côté serveur.
 */

interface Tour {
  role: 'user' | 'model';
  text: string;
}

function messageUtilisateur(code: string): string {
  switch (code) {
    case 'rate_limited':
      return 'Trop de questions à la minute. Patientez un instant avant de réessayer.';
    case 'unavailable':
      return 'L’assistant de l’Observatoire n’est pas activé sur ce site.';
    case 'truncated':
      return 'La réponse a été interrompue avant la fin. Reposez la question, ou formulez-la plus simplement.';
    case 'blocked':
      return 'L’assistant ne peut pas répondre à cette question.';
    default:
      return "L'assistant n'a pas pu répondre. Réessayez dans un instant.";
  }
}

function codeDepuisStatut(statut: number): string {
  if (statut === 404) return 'unavailable';
  if (statut === 429) return 'rate_limited';
  return 'backend_unavailable';
}

export const createObservatoireAdapter: ChatAdapterFactory = () => {
  const historique: Tour[] = [];
  // Identifiant du fil, propre à cette page : il regroupe les tours dans le suivi du
  // serveur et n'identifie personne (aléatoire, jamais conservé dans le navigateur).
  const fil = crypto.randomUUID();

  return {
    id: 'observatoire',

    async *send(question, ctx): AsyncIterable<ChatEvent> {
      let reponse: Response;
      try {
        reponse = await fetch('/api/migrations/assistant', {
          method: 'POST',
          signal: ctx.signal,
          headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
          body: JSON.stringify({
            question,
            lang: ctx.lang,
            history: historique.slice(-6),
            conversation_id: fil,
          }),
        });
      } catch (erreur) {
        if (ctx.signal.aborted) throw erreur;
        yield { type: 'error', code: 'network', message: messageUtilisateur('network') };
        return;
      }

      if (!reponse.ok || !reponse.body) {
        const code = codeDepuisStatut(reponse.status);
        const attente = Number.parseInt(reponse.headers.get('Retry-After') ?? '', 10);
        yield {
          type: 'error',
          code,
          message: messageUtilisateur(code),
          retryAfterSeconds: Number.isFinite(attente) ? attente : undefined,
        };
        return;
      }

      let texte = '';
      for await (const evenement of lireFluxSse(reponse.body, ctx.signal)) {
        let donnees: Record<string, unknown>;
        try {
          donnees = JSON.parse(evenement.data);
        } catch {
          continue;
        }

        if (evenement.event === 'token' && typeof donnees.text === 'string') {
          texte += donnees.text;
          yield { type: 'token', text: donnees.text };
        } else if (evenement.event === 'sources' && Array.isArray(donnees.figures)) {
          const sources: ChatSource[] = (donnees.figures as { id: string; title: string }[]).map(
            (figure) => ({
              externalId: figure.id,
              title: figure.title,
              // Adresse fournie par ce site lui-même : l'ancre publique de la figure.
              pageUrl: `/migrations#${figure.id}`,
            }),
          );
          yield { type: 'sources', sources };
        } else if (evenement.event === 'done') {
          historique.push({ role: 'user', text: question }, { role: 'model', text: texte });
          yield {
            type: 'done',
            conversationId: fil,
            meta: { model: donnees.model, latency_ms: donnees.latency_ms },
          };
          return;
        } else if (evenement.event === 'error') {
          const code = typeof donnees.code === 'string' ? donnees.code : 'backend_unavailable';
          yield { type: 'error', code, message: messageUtilisateur(code) };
          return;
        }
      }
      // Flux clos sans événement terminal : la coquille le traite comme un échec.
    },
  };
};
