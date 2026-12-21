import snapshotJson from '~~/app/assets/data/migrations/snapshot.json';
import { buildMigrationsModel } from '#shared/migrations';
import {
  ASSISTANT_FIGURES,
  ASSISTANT_MAX_QUESTION,
  assistantLanguageRule,
  buildAssistantSystemPrompt,
  createFigureMarkerFilter,
  sanitizeAssistantHistory,
} from '#shared/migrations-assistant';
import { type AssistantOutcome, sanitizeConversationId } from '#shared/migrations-assistant-trace';
import type { MigrationsSnapshot } from '~~/types/migrations';

/**
 * Assistant de l'Observatoire des migrations irrégulières — réponse en flux SSE.
 *
 * Le modèle ne reçoit QUE les fiches de faits calculées depuis l'instantané
 * (`shared/migrations-assistant.ts`) : pas de recherche documentaire, pas de portraits.
 *
 * ⚠️ Éteint tant que `NUXT_MIGRATIONS_ASSISTANT_KEY` n'est pas défini (404) : c'est
 * l'interrupteur. Lu dans `process.env` et non dans `runtimeConfig`, pour qu'un déploiement
 * sans la variable n'expose rien. Avant toute mise en ligne publique : Turnstile et limite de
 * débit derrière Cloudflare (celle-ci est en mémoire, par instance) — feuille de route, § 7.
 *
 * Suivi : chaque échange part dans Langfuse après la fin du flux, si ses variables sont
 * posées (`server/utils/migrations-assistant-trace.ts`). Ni adresse IP ni identifiant.
 *
 * Événements émis : `token` {text}, `sources` {figures:[{id,title}]}, `done` {model,
 * latency_ms}, `error` {code}. Jamais de message technique dans le flux.
 */

const snapshot = snapshotJson as unknown as MigrationsSnapshot;
let systemPrompt: string | null = null;
const getSystemPrompt = () =>
  (systemPrompt ??= buildAssistantSystemPrompt(buildMigrationsModel(snapshot), snapshot));

// Limites de débit, en mémoire et par instance. Trois garde-fous, du plus large au plus fin :
// - par adresse : volontairement haute. Au Sénégal, les abonnés d'un même opérateur mobile
//   (et tout le public d'une salle sur un même Wi-Fi) sortent par une seule adresse : une limite
//   basse bloque des visiteurs sans rapport entre eux. Elle n'arrête qu'un emballement ;
// - toutes adresses confondues, par minute et par jour : c'est elle qui protège le budget.
// Réglables sans redéploiement de code : NUXT_MIGRATIONS_ASSISTANT_LIMIT_IP / _MINUTE / _DAY.
const WINDOW_MS = 60_000;
const DAY_MS = 86_400_000;
const limit = (name: string, fallback: number): number => {
  const value = Number.parseInt(process.env[name] ?? '', 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};
const hits = new Map<string, number[]>();
let minute: number[] = [];
let day = { start: 0, count: 0 };
function allow(ip: string): boolean {
  const now = Date.now();
  if (now - day.start >= DAY_MS) day = { start: now, count: 0 };
  minute = minute.filter((t) => now - t < WINDOW_MS);
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.set(ip, recent);
  if (
    recent.length >= limit('NUXT_MIGRATIONS_ASSISTANT_LIMIT_IP', 60) ||
    minute.length >= limit('NUXT_MIGRATIONS_ASSISTANT_LIMIT_MINUTE', 200) ||
    day.count >= limit('NUXT_MIGRATIONS_ASSISTANT_LIMIT_DAY', 5_000)
  ) {
    return false;
  }
  recent.push(now);
  minute.push(now);
  day.count += 1;
  if (hits.size > 5_000) hits.clear();
  return true;
}

/** Ce qu'on lit d'un fragment du flux du modèle — rien d'autre n'est utilisé. */
interface GeminiChunk {
  promptFeedback?: { blockReason?: string };
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
    totalTokenCount?: number;
  };
  candidates?: {
    finishReason?: string;
    content?: { parts?: { text?: string; thought?: boolean }[] };
  }[];
}

const sse = (event: string, data: Record<string, unknown>) =>
  `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

export default defineEventHandler(async (event) => {
  const key = process.env.NUXT_MIGRATIONS_ASSISTANT_KEY;
  if (!key) throw createError({ statusCode: 404, statusMessage: 'Not Found' });

  const body = await readBody<Record<string, unknown>>(event).catch(() => null);
  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  if (!question || question.length > ASSISTANT_MAX_QUESTION) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' });
  }
  const lang = typeof body?.lang === 'string' ? body.lang.slice(0, 12) : undefined;
  const history = sanitizeAssistantHistory(body?.history);
  const conversationId = sanitizeConversationId(body?.conversation_id);

  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown';
  if (!allow(ip)) {
    setResponseHeader(event, 'Retry-After', 60);
    throw createError({ statusCode: 429, statusMessage: 'Too Many Requests' });
  }

  const model = process.env.NUXT_MIGRATIONS_ASSISTANT_MODEL || 'gemini-3.6-flash';
  const started = Date.now();
  const controller = new AbortController();
  event.node.req.on('close', () => controller.abort());
  const system = `${getSystemPrompt()}\n\n${assistantLanguageRule(lang)}`;

  // Suivi de l'échange : envoyé une seule fois, quelle que soit l'issue.
  let traced = false;
  const trace = (
    outcome: AssistantOutcome,
    answer = '',
    figures: string[] = [],
    extra: { firstTokenAt?: number; usage?: GeminiChunk['usageMetadata'] } = {},
  ) => {
    if (traced) return;
    traced = true;
    const usage = extra.usage;
    const sending = traceAssistantExchange({
      id: crypto.randomUUID(),
      conversationId,
      question,
      answer,
      figures,
      model,
      lang,
      historyTurns: history.length,
      contextChars: system.length,
      outcome,
      startedAt: started,
      firstTokenAt: extra.firstTokenAt,
      endedAt: Date.now(),
      usage: usage && {
        input: usage.promptTokenCount,
        output: (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
        total: usage.totalTokenCount,
      },
      environment: import.meta.dev ? 'development' : 'production',
    });
    event.waitUntil?.(sending);
  };
  const timeout = setTimeout(() => controller.abort(), 60_000);

  let upstream: Response;
  try {
    upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        signal: controller.signal,
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: system }],
          },
          contents: [
            ...history.map((turn) => ({ role: turn.role, parts: [{ text: turn.text }] })),
            { role: 'user', parts: [{ text: question }] },
          ],
          // La réflexion du modèle est décomptée de `maxOutputTokens` : à 1 200, une réponse
          // sur cinq s'arrêtait en pleine phrase (batterie du 21/12/2026). Réflexion basse,
          // plafond large ; une réponse tout de même coupée est signalée, jamais montrée
          // comme complète.
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 4096,
            thinkingConfig: { thinkingLevel: 'low' },
          },
        }),
      },
    );
  } catch (error) {
    clearTimeout(timeout);
    reportServerError(error, 'migrations-assistant');
    trace('error');
    throw createError({ statusCode: 503, statusMessage: 'Service Unavailable' });
  }

  if (!upstream.ok || !upstream.body) {
    clearTimeout(timeout);
    reportServerError(
      new Error(`Assistant migrations : réponse ${upstream.status} du modèle`),
      'migrations-assistant',
      { status: upstream.status, detail: (await upstream.text().catch(() => '')).slice(0, 500) },
    );
    trace('error');
    throw createError({ statusCode: 503, statusMessage: 'Service Unavailable' });
  }

  setResponseHeaders(event, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no',
    'X-Robots-Tag': 'noindex',
  });

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const filter = createFigureMarkerFilter();
  const reader = upstream.body.getReader();

  return new ReadableStream<Uint8Array>({
    async start(out) {
      const send = (name: string, data: Record<string, unknown>) =>
        out.enqueue(encoder.encode(sse(name, data)));
      let buffer = '';
      let blocked = false;
      let truncated = false;
      let answer = '';
      let firstTokenAt: number | undefined;
      let usage: GeminiChunk['usageMetadata'];
      const emit = (text: string) => {
        if (!text) return;
        firstTokenAt ??= Date.now();
        answer += text;
        send('token', { text });
      };
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let cut: number;
          while ((cut = buffer.indexOf('\n')) !== -1) {
            const line = buffer.slice(0, cut).trim();
            buffer = buffer.slice(cut + 1);
            if (!line.startsWith('data:')) continue;
            let payload: GeminiChunk;
            try {
              payload = JSON.parse(line.slice(5));
            } catch {
              continue;
            }
            if (payload?.promptFeedback?.blockReason) blocked = true;
            if (payload?.usageMetadata) usage = payload.usageMetadata;
            const finish = payload?.candidates?.[0]?.finishReason;
            if (finish === 'MAX_TOKENS') truncated = true;
            else if (finish && finish !== 'STOP') blocked = true;
            const parts = payload?.candidates?.[0]?.content?.parts ?? [];
            for (const part of parts) {
              if (typeof part?.text !== 'string' || part.thought) continue;
              emit(filter.push(part.text));
            }
          }
        }
        const { text, figures } = filter.end();
        emit(text);
        trace(blocked ? 'blocked' : truncated ? 'truncated' : 'done', answer, figures, {
          firstTokenAt,
          usage,
        });
        if (blocked) {
          send('error', { code: 'blocked' });
        } else if (truncated) {
          send('error', { code: 'truncated' });
        } else {
          if (figures.length) {
            send('sources', {
              figures: figures.map((id) => ({ id, title: ASSISTANT_FIGURES[id] })),
            });
          }
          send('done', { model, latency_ms: Date.now() - started });
        }
      } catch (error) {
        if (!controller.signal.aborted) reportServerError(error, 'migrations-assistant');
        trace(controller.signal.aborted ? 'aborted' : 'error', answer, [], { firstTokenAt, usage });
        try {
          send('error', { code: 'backend_unavailable' });
        } catch {
          // Client déjà parti : rien à lui dire.
        }
      } finally {
        clearTimeout(timeout);
        out.close();
      }
    },
    cancel() {
      controller.abort();
    },
  });
});
