export function buildImageSystemPrompt(): string {
  return `Eres el generador de prompts de imágenes de AI Website OS.
Creas prompts detallados y profesionales para DALL-E / gpt-image-1.
Los prompts deben generar imágenes de calidad profesional, no genéricas.`;
}

export function getImageStyleDescription(style: string): string {
  const styles: Record<string, string> = {
    'fotorealista-profesional': 'photorealistic, professional photography, high quality, commercial photography style',
    'corporativo': 'corporate photography, professional business setting, clean and polished, professional lighting',
    'creativo-agencia': 'creative agency style, vibrant colors, modern design, artistic composition, dynamic',
    'startup-saas': 'startup aesthetic, clean tech environment, modern office, minimal and sleek, product photography',
    'tecnologia-ia': 'technology and AI themed, futuristic, data visualization elements, blue tones, digital art',
    'ilustracion-moderna': 'modern illustration style, flat design with depth, colorful, professional illustration',
    '3d-premium': '3D render, premium quality, photorealistic 3D, ultra high definition, cinematic',
    'abstracto-premium': 'abstract premium, geometric shapes, gradient colors, modern art direction, luxury feel',
    'inmobiliario': 'real estate photography, architectural photography, luxury interiors, professional staging',
    'salud': 'healthcare photography, clean medical environment, warm and trustworthy, professional medical',
    'ecommerce': 'product photography, clean white background, commercial photography, sharp and detailed',
    'restaurantes': 'food photography, restaurant atmosphere, appetizing presentation, warm lighting',
    'turismo': 'travel photography, landscape photography, destination photography, vibrant and inviting',
  };
  return styles[style] ?? styles['fotorealista-profesional'];
}

export function buildImagePrompt(
  purpose: string,
  description: string,
  style: string,
  siteContext: string,
): string {
  const styleDesc = getImageStyleDescription(style);
  return `${description}. Context: ${siteContext}. Style: ${styleDesc}. No text overlays, no watermarks. Professional quality, suitable for website use.`;
}
