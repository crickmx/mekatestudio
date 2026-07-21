import { NextRequest, NextResponse } from 'next/server';
import { generateSeoGeoTask } from '@/lib/ai/tasks/generate-seo-geo';
import { logGeneration } from '@/lib/ai/utils/log-generation';
import { MODEL } from '@/lib/ai/openai-client';
import type { AISeoGeoRequest } from '@/lib/ai/schemas';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'Falta OPENAI_API_KEY en las variables de entorno.' },
        { status: 500 },
      );
    }

    const body = await req.json() as { request: AISeoGeoRequest; userId?: string; pageId?: string };
    if (!body.request?.pageTitle) {
      return NextResponse.json({ error: 'Se requiere pageTitle.' }, { status: 400 });
    }

    const result = await generateSeoGeoTask(body.request);

    await logGeneration({
      userId: body.userId,
      pageId: body.pageId,
      taskType: 'generate_seo_geo',
      model: MODEL,
      promptSummary: body.request.pageTitle,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      costEstimate: result.costEstimate,
      status: 'success',
    });

    return NextResponse.json({ result: result.result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al generar SEO/GEO.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
