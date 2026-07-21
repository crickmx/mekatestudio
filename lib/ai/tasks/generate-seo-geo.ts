import { chatCompletion, estimateCost } from '../openai-client';
import { buildSeoGeoSystemPrompt, buildSeoGeoUserPrompt } from '../prompts/seo-geo';
import type { AISeoGeoRequest, AIGeneratedSeoGeo } from '../schemas';

export interface GenerateSeoGeoResult {
  result: AIGeneratedSeoGeo;
  inputTokens: number;
  outputTokens: number;
  costEstimate: number;
}

export async function generateSeoGeoTask(req: AISeoGeoRequest): Promise<GenerateSeoGeoResult> {
  const system = buildSeoGeoSystemPrompt();
  const user = buildSeoGeoUserPrompt(req);

  const result = await chatCompletion(system, user, {
    maxTokens: 2000,
    temperature: 0.5,
    responseFormat: 'json_object',
  });

  let parsed: AIGeneratedSeoGeo;
  try {
    parsed = JSON.parse(result.content) as AIGeneratedSeoGeo;
  } catch {
    throw new Error('La IA devolvió un formato inválido al generar SEO/GEO.');
  }

  if (!parsed.seo || !parsed.geo) {
    throw new Error('Respuesta SEO/GEO incompleta de la IA.');
  }

  return {
    result: parsed,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    costEstimate: estimateCost(result.model, result.inputTokens, result.outputTokens),
  };
}
