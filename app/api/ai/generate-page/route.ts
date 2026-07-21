import { NextRequest, NextResponse } from 'next/server';
import { generatePageTask } from '@/lib/ai/tasks/generate-page';
import { logGeneration } from '@/lib/ai/utils/log-generation';
import { MODEL } from '@/lib/ai/openai-client';
import type { AIPageBrief } from '@/lib/ai/schemas';

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'Falta OPENAI_API_KEY en las variables de entorno.' },
        { status: 500 },
      );
    }

    const body = await req.json() as { brief: AIPageBrief; userId?: string; siteId?: string };
    if (!body.brief?.pagePrompt) {
      return NextResponse.json({ error: 'Se requiere un prompt de página.' }, { status: 400 });
    }

    const result = await generatePageTask(body.brief);

    await logGeneration({
      userId: body.userId,
      siteId: body.siteId,
      taskType: 'generate_page',
      model: result.page ? MODEL : MODEL,
      promptSummary: body.brief.pagePrompt,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      costEstimate: result.costEstimate,
      status: 'success',
    });

    return NextResponse.json({ page: result.page });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al generar la página.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
