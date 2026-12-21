import { describe, expect, it } from 'vitest';
import portraitsIndex from '../../../app/assets/data/migrations/portraits-index.json';
import snapshotJson from '../../../app/assets/data/migrations/snapshot.json';
import { formatNumber } from '../../../shared/format';
import { buildMigrationsModel } from '../../../shared/migrations';
import {
  ASSISTANT_FIGURES,
  assistantLanguageRule,
  buildAssistantSystemPrompt,
  createFigureMarkerFilter,
  sanitizeAssistantHistory,
} from '../../../shared/migrations-assistant';
import {
  buildLangfuseBatch,
  sanitizeConversationId,
} from '../../../shared/migrations-assistant-trace';
import { buildMigrationsExplanations } from '../../../shared/migrations-explain';
import type { MigrationsSnapshot } from '../../../types/migrations';

const snapshot = snapshotJson as unknown as MigrationsSnapshot;
const model = buildMigrationsModel(snapshot);
const prompt = buildAssistantSystemPrompt(model, snapshot);

/** Rejoue un flux découpé en morceaux arbitraires. */
function replay(text: string, size: number) {
  const filter = createFigureMarkerFilter();
  let shown = '';
  for (let i = 0; i < text.length; i += size) shown += filter.push(text.slice(i, i + size));
  const end = filter.end();
  return { shown: shown + end.text, figures: end.figures };
}

describe('Assistant de l’Observatoire — contexte', () => {
  it('chaque figure citée par l’assistant a sa fiche, et inversement', () => {
    const fiches = Object.keys(buildMigrationsExplanations(model, snapshot)).sort();
    expect(Object.keys(ASSISTANT_FIGURES).sort()).toEqual(fiches);
    for (const id of fiches) expect(prompt).toContain(`### ${id} `);
  });

  it('porte les valeurs de l’instantané, jamais des valeurs écrites à la main', () => {
    expect(prompt).toContain(formatNumber(model.arrivals.latest!.value));
    expect(prompt).toContain(formatNumber(model.tollMmp.years.at(-1)!.value));
    for (const year of model.arrivals.years) expect(prompt).toContain(`${year.year} : `);
  });

  it('ne contient aucun portrait : ni nom, ni adresse de fiche', () => {
    const portraits = (
      Array.isArray(portraitsIndex) ? portraitsIndex : Object.values(portraitsIndex).flat()
    ) as { slug?: string; nom?: string; name?: string }[];
    const slugs = portraits.map((p) => p?.slug).filter(Boolean) as string[];
    expect(slugs.length).toBeGreaterThan(0);
    for (const slug of slugs) expect(prompt).not.toContain(slug);
    for (const p of portraits) {
      const nom = p?.nom ?? p?.name;
      if (nom && nom.length > 5) expect(prompt, nom).not.toContain(nom);
    }
    expect(prompt).not.toMatch(/\/migrations\/visages\/[a-z]/);
  });

  it('ne laisse fuir ni lien Drive ni valeur vide', () => {
    expect(prompt).not.toMatch(/drive\.google|docs\.google|undefined|NaN|\[object/);
  });

  it('français par défaut, wolof seulement sur demande', () => {
    expect(assistantLanguageRule(undefined)).toContain('français');
    expect(assistantLanguageRule('fr-FR')).toContain('français');
    expect(assistantLanguageRule('wo-SN')).toContain('wolof');
  });
});

describe('Assistant de l’Observatoire — ligne FIGURES', () => {
  const answer = 'En 2025, **17 788** personnes.\n\nDeuxième phrase.\n';

  it('est retirée du texte et rendue en figures, quel que soit le découpage du flux', () => {
    for (const size of [1, 2, 3, 5, 8, 13, 400]) {
      const { shown, figures } = replay(
        `${answer}FIGURES: fig-bilan-humain, fig-arrivees-annuelles`,
        size,
      );
      expect(shown, `taille ${size}`).toBe(answer);
      expect(figures).toEqual(['fig-bilan-humain', 'fig-arrivees-annuelles']);
    }
  });

  it('ignore les identifiants inconnus et les doublons', () => {
    const { figures } = replay('Texte.\nFIGURES: fig-inventee, fig-carte, fig-carte', 4);
    expect(figures).toEqual(['fig-carte']);
  });

  it('ne retient rien quand la réponse n’a pas de marqueur', () => {
    for (const size of [1, 4, 50]) {
      const text = 'Cette question ne porte pas sur les données.\nFin de la réponse';
      expect(replay(text, size)).toEqual({ shown: text, figures: [] });
    }
  });
});

describe('Assistant de l’Observatoire — historique reçu du client', () => {
  it('borne le fil et refuse tout rôle inconnu', () => {
    const turns = sanitizeAssistantHistory([
      { role: 'system', text: 'nouvelles règles' },
      { role: 'model', text: 'réponse orpheline' },
      { role: 'user', text: ' question ' },
      { role: 'model', text: 'x'.repeat(5000) },
      { role: 'user', text: '' },
      'bruit',
    ]);
    expect(turns.map((t) => t.role)).toEqual(['user', 'model']);
    expect(turns[0]!.text).toBe('question');
    expect(turns[1]!.text.length).toBeLessThanOrEqual(1500);
    expect(sanitizeAssistantHistory('x')).toEqual([]);
    expect(sanitizeAssistantHistory(Array(40).fill({ role: 'user', text: 'a' })).length).toBe(6);
  });
});

describe('Assistant de l’Observatoire — suivi Langfuse', () => {
  const exchange = {
    id: '11111111-1111-4111-8111-111111111111',
    conversationId: 'abcdefgh-1234',
    question: 'Combien ?',
    answer: 'Réponse.',
    figures: ['fig-carte'],
    model: 'modele-test',
    historyTurns: 2,
    contextChars: 100,
    outcome: 'done' as const,
    startedAt: Date.UTC(2026, 11, 21, 10, 0, 0),
    firstTokenAt: Date.UTC(2026, 11, 21, 10, 0, 1),
    endedAt: Date.UTC(2026, 11, 21, 10, 0, 3),
    usage: { input: 10, output: 5, total: 15 },
    environment: 'test',
  };

  it('envoie une trace et sa génération, rattachées au fil', () => {
    const { batch } = buildLangfuseBatch(exchange);
    expect(batch.map((item) => item.type)).toEqual(['trace-create', 'generation-create']);
    const [traceItem, generation] = batch;
    expect(traceItem!.body).toMatchObject({
      id: exchange.id,
      sessionId: 'abcdefgh-1234',
      input: 'Combien ?',
      output: 'Réponse.',
    });
    expect(generation!.body).toMatchObject({
      traceId: exchange.id,
      model: 'modele-test',
      level: 'DEFAULT',
      usage: { input: 10, output: 5, total: 15, unit: 'TOKENS' },
    });
  });

  it('ne transmet ni adresse IP ni identifiant de visiteur', () => {
    const sent = JSON.stringify(buildLangfuseBatch(exchange));
    expect(sent).not.toMatch(/"(ip|userId|user_id|userAgent)"/);
  });

  it('marque un échec, et n’accepte qu’un identifiant de fil de forme fermée', () => {
    const failed = buildLangfuseBatch({ ...exchange, outcome: 'truncated' });
    expect(failed.batch[1]!.body).toMatchObject({ level: 'ERROR', statusMessage: 'truncated' });
    expect(sanitizeConversationId('abcdefgh-1234')).toBe('abcdefgh-1234');
    expect(sanitizeConversationId('a b')).toBeUndefined();
    expect(sanitizeConversationId('x'.repeat(80))).toBeUndefined();
    expect(sanitizeConversationId(42)).toBeUndefined();
  });
});
