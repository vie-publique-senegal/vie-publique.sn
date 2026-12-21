// Suivi des échanges de l'assistant de l'Observatoire dans Langfuse (serveur de Vie Publique).
//
// Module PUR : il construit le lot envoyé à `POST <hôte>/api/public/ingestion`, rien d'autre.
// L'envoi (et la garantie « une panne du suivi n'est jamais une panne de l'assistant ») vit
// dans `server/utils/migrations-assistant-trace.ts`.
//
// Ce qui part : la question, la réponse, les figures citées, le modèle, les durées, les
// jetons. Ce qui ne part JAMAIS : l'adresse IP, un identifiant de visiteur, le contexte
// envoyé au modèle (identique à chaque question : seule sa taille est notée).
// ⚠️ Une question peut contenir le nom d'une personne : l'accès au projet Langfuse et la
// durée de conservation sont à fixer par la rédaction (feuille de route, chantier 7).

export type AssistantOutcome = 'done' | 'blocked' | 'truncated' | 'error' | 'aborted';

export interface AssistantExchange {
  /** Identifiant de l'échange (UUID), généré par le serveur. */
  id: string;
  /** Fil de conversation, généré par le navigateur ; sert seulement à regrouper les tours. */
  conversationId?: string;
  question: string;
  answer: string;
  figures: string[];
  model: string;
  lang?: string;
  /** Nombre de tours d'historique reçus avec la question. */
  historyTurns: number;
  /** Taille du contexte envoyé au modèle, en caractères. */
  contextChars: number;
  outcome: AssistantOutcome;
  startedAt: number;
  firstTokenAt?: number;
  endedAt: number;
  usage?: { input?: number; output?: number; total?: number };
  environment: string;
}

const iso = (ms: number) => new Date(ms).toISOString();

/** Identifiant de fil accepté du client : forme fermée, sinon ignoré. */
export function sanitizeConversationId(input: unknown): string | undefined {
  return typeof input === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(input) ? input : undefined;
}

/** Lot Langfuse : une trace et sa génération. */
export function buildLangfuseBatch(exchange: AssistantExchange) {
  const failed = exchange.outcome !== 'done';
  const metadata = {
    figures: exchange.figures,
    outcome: exchange.outcome,
    lang: exchange.lang ?? 'fr',
    history_turns: exchange.historyTurns,
    context_chars: exchange.contextChars,
  };
  return {
    batch: [
      {
        id: `${exchange.id}-t`,
        type: 'trace-create',
        timestamp: iso(exchange.endedAt),
        body: {
          id: exchange.id,
          name: 'observatoire-assistant',
          timestamp: iso(exchange.startedAt),
          sessionId: exchange.conversationId,
          environment: exchange.environment,
          input: exchange.question,
          output: exchange.answer,
          metadata,
          tags: ['observatoire', `outcome:${exchange.outcome}`],
        },
      },
      {
        id: `${exchange.id}-g`,
        type: 'generation-create',
        timestamp: iso(exchange.endedAt),
        body: {
          id: `${exchange.id}-gen`,
          traceId: exchange.id,
          name: 'reponse',
          environment: exchange.environment,
          startTime: iso(exchange.startedAt),
          completionStartTime: exchange.firstTokenAt ? iso(exchange.firstTokenAt) : undefined,
          endTime: iso(exchange.endedAt),
          model: exchange.model,
          input: exchange.question,
          output: exchange.answer,
          level: failed && exchange.outcome !== 'aborted' ? 'ERROR' : 'DEFAULT',
          statusMessage: failed ? exchange.outcome : undefined,
          usage: exchange.usage ? { ...exchange.usage, unit: 'TOKENS' } : undefined,
          metadata,
        },
      },
    ],
  };
}
