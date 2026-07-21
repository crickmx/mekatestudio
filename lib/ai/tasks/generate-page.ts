import { chatCompletion, estimateCost } from '../openai-client';
import { buildGeneratePageSystemPrompt, buildGeneratePageUserPrompt } from '../prompts/generate-page';
import type { AIPageBrief, AIGeneratedPage } from '../schemas';

export interface GeneratePageResult {
  page: AIGeneratedPage;
  inputTokens: number;
  outputTokens: number;
  costEstimate: number;
}

function repairSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

export async function generatePageTask(brief: AIPageBrief): Promise<GeneratePageResult> {
  const system = buildGeneratePageSystemPrompt();
  const user = buildGeneratePageUserPrompt(brief);

  const result = await chatCompletion(system, user, {
    maxTokens: 6000,
    temperature: 0.7,
    responseFormat: 'json_object',
  });

  let parsed: Partial<AIGeneratedPage>;
  try {
    parsed = JSON.parse(result.content) as Partial<AIGeneratedPage>;
  } catch {
    throw new Error('La IA devolvió una respuesta con formato inválido.');
  }

  if (!parsed.title || !parsed.blocks?.length) {
    throw new Error('La página generada no tiene título o bloques válidos.');
  }

  const page: AIGeneratedPage = {
    title: parsed.title,
    slug: repairSlug(parsed.slug ?? parsed.title),
    parentSlug: parsed.parentSlug ?? null,
    menuLabel: parsed.menuLabel ?? parsed.title,
    pageType: parsed.pageType ?? 'general',
    status: 'published',
    blocks: parsed.blocks ?? [],
    seo: parsed.seo ?? {
      meta_title: parsed.title,
      meta_description: '',
      og_title: parsed.title,
      og_description: '',
      canonical_url: '',
    },
    geo: parsed.geo ?? {
      semantic_keywords: [],
      topical_entities: [],
      ai_summary: '',
      ai_context: '',
      content_topics: [],
    },
    imagePlan: parsed.imagePlan ?? [],
    sort_order: 99,
  };

  return {
    page,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    costEstimate: estimateCost(result.model, result.inputTokens, result.outputTokens),
  };
}
