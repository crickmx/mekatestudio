import { createClient } from '@supabase/supabase-js';
import type { AIImproveAction } from '../schemas';

export interface LogGenerationParams {
  userId?: string;
  siteId?: string;
  pageId?: string;
  taskType: string;
  model: string;
  promptSummary: string;
  inputTokens: number;
  outputTokens: number;
  costEstimate: number;
  status?: 'success' | 'error';
  errorMessage?: string;
}

export async function logGeneration(params: LogGenerationParams): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !key) return;

  try {
    const client = createClient(supabaseUrl, key);
    await client.from('ai_generations').insert({
      user_id: params.userId ?? null,
      site_id: params.siteId ?? null,
      page_id: params.pageId ?? null,
      task_type: params.taskType,
      model: params.model,
      prompt_summary: params.promptSummary.substring(0, 300),
      input_tokens: params.inputTokens,
      output_tokens: params.outputTokens,
      cost_estimate: params.costEstimate,
      status: params.status ?? 'success',
      error_message: params.errorMessage ?? '',
    });
  } catch {
    // Non-critical: never break the main flow due to logging failure
  }
}

export function getImproveActionLabel(action: AIImproveAction): string {
  const labels: Record<AIImproveAction, string> = {
    improve_copy: 'Mejorar copy',
    more_persuasive: 'Más persuasivo',
    more_premium: 'Más premium',
    shorter: 'Más corto',
    clearer: 'Más claro',
    optimize_seo: 'Optimizar SEO',
    optimize_geo: 'Optimizar GEO',
    generate_variation: 'Generar variación',
    stronger_cta: 'CTA más fuerte',
  };
  return labels[action];
}
