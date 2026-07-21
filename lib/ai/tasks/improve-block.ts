import { chatCompletion, estimateCost } from '../openai-client';
import { buildImproveBlockSystemPrompt, buildImproveBlockUserPrompt } from '../prompts/improve-block';
import type { AIBlockImproveRequest } from '../schemas';
import type { Block } from '@/lib/blocks/types';

export interface ImproveBlockResult {
  improvedData: Block['data'];
  inputTokens: number;
  outputTokens: number;
  costEstimate: number;
}

export async function improveBlockTask(req: AIBlockImproveRequest): Promise<ImproveBlockResult> {
  const system = buildImproveBlockSystemPrompt();
  const user = buildImproveBlockUserPrompt(req);

  const result = await chatCompletion(system, user, {
    maxTokens: 2000,
    temperature: 0.8,
    responseFormat: 'json_object',
  });

  let improvedData: Block['data'];
  try {
    improvedData = JSON.parse(result.content) as Block['data'];
  } catch {
    throw new Error('La IA devolvió un formato inválido al mejorar el bloque.');
  }

  return {
    improvedData,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    costEstimate: estimateCost(result.model, result.inputTokens, result.outputTokens),
  };
}
