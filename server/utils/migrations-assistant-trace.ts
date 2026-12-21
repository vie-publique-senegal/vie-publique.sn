import { type AssistantExchange, buildLangfuseBatch } from '#shared/migrations-assistant-trace';

/**
 * Envoi d'un échange de l'assistant de l'Observatoire à Langfuse.
 *
 * Éteint tant que les TROIS variables ne sont pas posées (`process.env`, lu à chaque appel) :
 * `NUXT_MIGRATIONS_LANGFUSE_HOST`, `NUXT_MIGRATIONS_LANGFUSE_PUBLIC_KEY`,
 * `NUXT_MIGRATIONS_LANGFUSE_SECRET_KEY`.
 *
 * Garantie : ne lève jamais, ne retarde jamais la réponse (appelé après la fin du flux,
 * borné à 5 s). Un échec est remonté au monitoring, pas au visiteur.
 */
export function assistantTraceEnabled(): boolean {
  return Boolean(
    process.env.NUXT_MIGRATIONS_LANGFUSE_HOST &&
    process.env.NUXT_MIGRATIONS_LANGFUSE_PUBLIC_KEY &&
    process.env.NUXT_MIGRATIONS_LANGFUSE_SECRET_KEY,
  );
}

export async function traceAssistantExchange(exchange: AssistantExchange): Promise<void> {
  if (!assistantTraceEnabled()) return;
  const host = process.env.NUXT_MIGRATIONS_LANGFUSE_HOST!.replace(/\/+$/, '');
  const auth = Buffer.from(
    `${process.env.NUXT_MIGRATIONS_LANGFUSE_PUBLIC_KEY}:${process.env.NUXT_MIGRATIONS_LANGFUSE_SECRET_KEY}`,
  ).toString('base64');
  try {
    const response = await fetch(`${host}/api/public/ingestion`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Basic ${auth}` },
      body: JSON.stringify(buildLangfuseBatch(exchange)),
      signal: AbortSignal.timeout(5_000),
    });
    // 207 : Langfuse répond par élément ; un refus partiel est un échec à connaître.
    const result = (await response.json().catch(() => null)) as { errors?: unknown[] } | null;
    if (!response.ok || result?.errors?.length) {
      throw new Error(
        `Langfuse : réponse ${response.status}, ${result?.errors?.length ?? 0} refus`,
      );
    }
  } catch (error) {
    reportServerError(error, 'migrations-assistant-trace');
  }
}
