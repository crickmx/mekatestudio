import { NextRequest, NextResponse } from 'next/server';
import { generateAndUploadImageTask } from '@/lib/ai/tasks/generate-image';
import { logGeneration } from '@/lib/ai/utils/log-generation';
import { IMAGE_MODEL } from '@/lib/ai/openai-client';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'Falta OPENAI_API_KEY en las variables de entorno.' },
        { status: 500 },
      );
    }

    const body = await req.json() as {
      purpose: string;
      description: string;
      imageStyle: string;
      siteContext: string;
      siteId: string;
      userId?: string;
    };

    if (!body.description || !body.siteId) {
      return NextResponse.json({ error: 'Se requieren description y siteId.' }, { status: 400 });
    }

    const result = await generateAndUploadImageTask(
      body.purpose ?? 'general',
      body.description,
      body.imageStyle ?? 'fotorealista-profesional',
      body.siteContext ?? '',
      body.siteId,
    );

    await logGeneration({
      userId: body.userId,
      siteId: body.siteId,
      taskType: 'generate_image',
      model: IMAGE_MODEL,
      promptSummary: body.description,
      inputTokens: 0,
      outputTokens: 0,
      costEstimate: 0.04,
      status: 'success',
    });

    return NextResponse.json({ publicUrl: result.publicUrl, storagePath: result.storagePath });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al generar la imagen.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
