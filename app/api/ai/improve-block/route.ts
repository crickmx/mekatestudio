import { NextRequest, NextResponse } from 'next/server';
import { improveBlockTask } from '@/lib/ai/tasks/improve-block';
import { logGeneration } from '@/lib/ai/utils/log-generation';
import { MODEL } from '@/lib/ai/openai-client';
import type { AIBlockImproveRequest } from '@/lib/ai/schemas';

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'Falta OPENAI_API_KEY en las variables de entorno.' },
        { status: 500 },
      );
    }

    const body = await req.json() as { request: AIBlockImproveRequest; userId?: string };
    if (!body.request?.blockType || !body.request?.action) {
      return NextResponse.json({ error: 'Se requieren blockType y action.' }, { status: 400 });
    }

    const result = await improveBlockTask(body.request);

    await logGeneration({
      userId: body.userId,
      taskType: `improve_block_${body.request.action}`,
      model: MODEL,
      promptSummary: `${body.request.blockType} - ${body.request.action}`,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      costEstimate: result.costEstimate,
      status: 'success',
    });

    return NextResponse.json({ improvedData: result.improvedData });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al mejorar el bloque.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
