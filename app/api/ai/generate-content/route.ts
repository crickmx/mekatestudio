import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/ai/openai-client';

const systemPrompts: Record<string, string> = {
  blog: `Eres un experto redactor de contenido SEO en español. Genera artículos de blog completos, bien estructurados, con introducción, secciones con subtítulos H2/H3, y conclusión. Usa markdown. El tono debe ser profesional pero cercano.`,
  social: `Eres un experto en social media marketing en español. Genera posts atractivos para redes sociales (Instagram, Facebook, LinkedIn). Incluye variantes para cada red, emojis relevantes, hashtags optimizados, y un call-to-action claro. Usa un tono dinámico y persuasivo.`,
  email: `Eres un experto en email marketing en español. Genera emails de marketing completos con: asunto principal, asunto alternativo (A/B), preheader, saludo, cuerpo del mensaje bien estructurado, CTA claro, y cierre. El tono debe ser persuasivo y personal.`,
  copy: `Eres un experto en copywriting publicitario en español. Genera copy de alto impacto para anuncios y landing pages. Incluye: headline principal, subheadline, propuesta de valor, bullets de beneficios, objeciones resueltas, y múltiples CTAs. Usa técnicas de persuasión probadas.`,
  ad: `Eres un experto en publicidad pagada (Google Ads, Meta Ads) en español. Genera anuncios completos con: titulares (máx 30 caracteres para Google), descripciones, variantes para A/B testing, copy para imagen, y recomendaciones de segmentación. Optimizado para conversiones.`,
  script: `Eres un experto en creación de contenido para video en español. Genera guiones completos para YouTube, Reels y TikTok con: hook de apertura (primeros 3 segundos), desarrollo, puntos clave, transiciones, y llamada a la acción final. Incluye notas de producción.`,
};

export async function POST(req: NextRequest) {
  try {
    const { format, prompt } = await req.json();

    if (!format || !prompt?.trim()) {
      return NextResponse.json({ error: 'Faltan parámetros: format y prompt son requeridos' }, { status: 400 });
    }

    const systemPrompt = systemPrompts[format];
    if (!systemPrompt) {
      return NextResponse.json({ error: 'Formato no válido' }, { status: 400 });
    }

    const result = await chatCompletion(systemPrompt, prompt.trim(), {
      maxTokens: 3000,
      temperature: 0.75,
      responseFormat: 'text',
    });

    return NextResponse.json({ content: result.content, model: result.model });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error interno';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
