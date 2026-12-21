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
 * Événements émis : `token` {text}, `sources` {figures:[{id,title}]}, `done` {model,
 * latency_ms}, `error` {code}. Jamais de message technique dans le flux.
 */

const snapshot = snapshotJson as unknown as MigrationsSnapshot;
let systemPrompt: string | null = null;
const getSystemPrompt = () =>
  (systemPrompt ??= buildAssistantSystemPrompt(buildMigrationsModel(snapshot), snapshot));

// Limite de débit minimale : 8 questions par minute et par adresse.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const hits = new Map<string, number[]>();
function allow(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5_000) hits.clear();
  return true;
}

/** Ce qu'on lit d'un fragment du flux du modèle — rien d'autre n'est utilisé. */
interface GeminiChunk {
  promptFeedback?: { blockReason?: string };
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

  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown';
  if (!allow(ip)) {
    setResponseHeader(event, 'Retry-After', 60);
    throw createError({ statusCode: 429, statusMessage: 'Too Many Requests' });
  }

  const model = process.env.NUXT_MIGRATIONS_ASSISTANT_MODEL || 'gemini-3.6-flash';
  const started = Date.now();
  const controller = new AbortController();
  event.node.req.on('close', () => controller.abort());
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
            parts: [{ text: `${getSystemPrompt()}\n\n${assistantLanguageRule(lang)}` }],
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
    throw createError({ statusCode: 503, statusMessage: 'Service Unavailable' });
  }

  if (!upstream.ok || !upstream.body) {
    clearTimeout(timeout);
    reportServerError(
      new Error(`Assistant migrations : réponse ${upstream.status} du modèle`),
      'migrations-assistant',
      { status: upstream.status, detail: (await upstream.text().catch(() => '')).slice(0, 500) },
    );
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
            const finish = payload?.candidates?.[0]?.finishReason;
            if (finish === 'MAX_TOKENS') truncated = true;
            else if (finish && finish !== 'STOP') blocked = true;
            const parts = payload?.candidates?.[0]?.content?.parts ?? [];
            for (const part of parts) {
              if (typeof part?.text !== 'string' || part.thought) continue;
              const text = filter.push(part.text);
              if (text) send('token', { text });
            }
          }
        }
        const { text, figures } = filter.end();
        if (text) send('token', { text });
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
