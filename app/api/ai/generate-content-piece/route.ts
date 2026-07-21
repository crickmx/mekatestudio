import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/ai/openai-client';
import {
  buildContentPiecePrompts,
  normalizeImagePrompts,
} from '@/lib/ai/content-piece-prompts';
import type { ContentBrand, ContentRobot, ContentBrandMemory } from '@/lib/supabase/types';

export const maxDuration = 120;

// Re-export types so existing imports still work
export type { ContentGenerationResult, GeneratedSlide } from '@/lib/ai/content-piece-prompts';

export interface ContentGenerationRequest {
  topic: string;
  objective: string;
  primaryBrand: ContentBrand;
  secondaryBrands?: ContentBrand[];
  robot: ContentRobot;
  networks: string[];
  formats: Array<{ network: string; format: string; dimensions: string; isCarousel?: boolean }>;
  campaignContext?: string;
  memory?: ContentBrandMemory[];
  extraInstructions?: string;
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'OPENAI_API_KEY no configurada.' }, { status: 500 });
    }

    const body = await req.json() as ContentGenerationRequest;

    if (!body.primaryBrand?.id) return NextResponse.json({ error: 'Marca principal requerida.' }, { status: 400 });
    if (!body.robot?.id) return NextResponse.json({ error: 'Robot requerido.' }, { status: 400 });
    if (!body.networks?.length) return NextResponse.json({ error: 'Selecciona al menos una red social.' }, { status: 400 });
    if (!body.formats?.length) return NextResponse.json({ error: 'Selecciona al menos un formato.' }, { status: 400 });
    if (!body.topic?.trim()) return NextResponse.json({ error: 'El tema del contenido es requerido.' }, { status: 400 });
    if (!body.objective?.trim()) return NextResponse.json({ error: 'El objetivo del contenido es requerido.' }, { status: 400 });

    const { systemPrompt, userPrompt, nonCarouselFormats, brandContext, safeVisionUrls } = buildContentPiecePrompts(body);

    const result = await chatCompletion(systemPrompt, userPrompt, {
      maxTokens: 4000,
      temperature: 0.7,
      responseFormat: 'json_object',
      visionImageUrls: safeVisionUrls.length ? safeVisionUrls : undefined,
    });

    const rawContent = result.content.trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parsed = normalizeImagePrompts(JSON.parse(rawContent), nonCarouselFormats, body.primaryBrand, body.topic);

    return NextResponse.json({
      result: parsed,
      brandContext,
      model: result.model,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
    });

  } catch (err) {
    const raw = err instanceof Error ? err.message : 'Error al generar contenido.';
    console.error('[generate-content-piece] error:', raw, err);
    const message = raw === 'Connection error.'
      ? 'No se pudo conectar con OpenAI. Verifica que el servidor tenga acceso a internet y que OPENAI_API_KEY sea válida.'
      : raw;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
