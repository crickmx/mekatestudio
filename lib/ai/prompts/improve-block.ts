import type { AIBlockImproveRequest, AIImproveAction } from '../schemas';

const ACTION_INSTRUCTIONS: Record<AIImproveAction, string> = {
  improve_copy: 'Mejora el copy general: hazlo más claro, atractivo y profesional. Mantén la esencia del contenido original.',
  more_persuasive: 'Reescribe el contenido para ser más persuasivo. Usa técnicas de copywriting: beneficios claros, urgencia sutil, prueba social implícita.',
  more_premium: 'Eleva el tono a nivel premium/lujo. Vocabulario sofisticado, propuesta de valor exclusiva, sin ser arrogante.',
  shorter: 'Acorta el contenido al 60% sin perder el mensaje principal. Frases concisas e impactantes.',
  clearer: 'Simplifica el contenido. Frases cortas, palabras comunes, mensaje directo. Más fácil de entender.',
  optimize_seo: 'Optimiza para SEO: incluye keywords naturalmente en título y texto, mejora la densidad semántica, añade variaciones de keywords relevantes.',
  optimize_geo: 'Optimiza para GEO/AI: responde preguntas específicas, incluye entidades semánticas, formato estructurado que los LLMs pueden citar fácilmente.',
  generate_variation: 'Genera una variación creativa del mismo mensaje. Diferente ángulo, misma propuesta de valor.',
  stronger_cta: 'Fortalece el CTA: más urgente, más específico en el beneficio, más accionable. El botón debe generar deseo de hacer clic.',
};

export function buildImproveBlockSystemPrompt(): string {
  return `Eres el asistente de mejora de bloques de AI Website OS.
Recibes un bloque JSON de una página web y lo mejoras según la acción solicitada.
REGLA CRÍTICA: Devuelve ÚNICAMENTE el JSON del campo "data" del bloque mejorado. Sin texto adicional.
Mantén la estructura exacta de los campos — solo cambia los valores de texto.
Si el bloque tiene items o fields array, mejóralos todos.`;
}

export function buildImproveBlockUserPrompt(req: AIBlockImproveRequest): string {
  const brandCtx = req.siteContext
    ? [
        req.siteContext.tagline ? `Tagline: "${req.siteContext.tagline}"` : '',
        req.siteContext.adjectives?.length ? `Adjetivos de marca: ${req.siteContext.adjectives.join(', ')}` : '',
        req.siteContext.visualStyle ? `Estilo visual: ${req.siteContext.visualStyle}` : '',
      ].filter(Boolean).join(' · ')
    : '';

  return `ACCIÓN: ${ACTION_INSTRUCTIONS[req.action]}

TIPO DE BLOQUE: ${req.blockType}
${req.siteContext ? `CONTEXTO: Sitio "${req.siteContext.name}", industria "${req.siteContext.industry}", tono "${req.siteContext.tone}"` : ''}
${brandCtx ? `IDENTIDAD: ${brandCtx}` : ''}

BLOQUE ACTUAL:
${JSON.stringify(req.blockData, null, 2)}

Devuelve el data del bloque mejorado en JSON válido. Conserva todos los campos, solo mejora los textos.`;
}
