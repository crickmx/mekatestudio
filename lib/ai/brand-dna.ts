import OpenAI from 'openai';

export interface BrandVisualDNA {
  illustrationStyle: string;
  compositionPatterns: string[];
  colorUsage: string;
  typographyStyle: string;
  recurringElements: string[];
  brandMascot: string;
  logoTreatment: string;
  backgroundStyle: string;
  contentDensity: string;
  overallAesthetic: string;
}

export interface SlideVisualSpec {
  slideIndex: number;
  dominantColor: string;
  secondaryColor: string;
  layout: string;
  illustrationFocus: string;
  textPlacement: string;
  mood: string;
  backgroundTreatment: string;
}

export interface CampaignVisualSystem {
  campaignAesthetic: string;
  consistentElements: string[];
  slides: SlideVisualSpec[];
}

/**
 * Uses GPT-4o vision to extract a structured Brand Visual DNA from brand images.
 * Returns null (instead of throwing) so callers can fall back to the static profile.
 */
export async function analyzeBrandVisualDNA(
  brandName: string,
  imageBuffers: Buffer[],
): Promise<BrandVisualDNA | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || !imageBuffers.length) return null;

  try {
    const client = new OpenAI({ apiKey, timeout: 12_000 });

    const imageContent: OpenAI.Chat.ChatCompletionContentPart[] = imageBuffers
      .slice(0, 4)
      .map(buf => ({
        type: 'image_url' as const,
        image_url: {
          url: `data:image/jpeg;base64,${buf.toString('base64')}`,
          detail: 'high' as const,
        },
      }));

    const response = await client.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text' as const,
              text: `You are a senior brand designer analyzing ${brandName}'s visual identity. Study these brand assets carefully.

Return ONLY a valid JSON object with exactly these fields — be specific and detailed, not generic:

{
  "illustrationStyle": "describe the exact art style — flat 2D vector vs photo vs 3D, line weight, rendering technique, shadow style, outline thickness",
  "brandMascot": "If the brand has a character/mascot, describe it with EXTREME precision so it can be reproduced identically: species, body color (exact hex if possible), body proportions (head-to-body ratio), ear shape/size, clothing (exact garment types, colors with hex codes, patterns), facial features (eye shape, nose, mouth style), limb style, any accessories. If no mascot exists, write 'none'",
  "compositionPatterns": ["list 3-5 SPECIFIC layout patterns you observe — e.g. 'vertical split: 55% left brand color block, 45% right white content zone', 'full bleed brand color with centered white illustration and bold headline'"],
  "colorUsage": "Describe ALL colors used across the brand materials — not just the primary palette. Include background colors, accent colors, icon colors, text colors, decorative element colors. List every distinct color you see with approximate hex codes and how each is used.",
  "typographyStyle": "font weight (light/regular/bold/black), text size hierarchy, how headlines differ from body, text color on dark vs light backgrounds",
  "recurringElements": ["list ALL specific graphic elements that repeat: icon styles, checkmark styles, shield shapes, decorative elements, frame styles, badge designs — with exact colors and shapes"],
  "logoTreatment": "exactly how and where the logo appears — position (bottom-left, bottom-center, bottom-right?), size relative to image, any lockup elements (tagline, color bar, badge, etc.) around it, what background it sits on",
  "backgroundStyle": "how backgrounds are structured — split color panels, full bleed solid, gradient direction, textured areas, photo + overlay. What percentage is the brand color vs white/neutral?",
  "contentDensity": "minimal / balanced / dense — and why",
  "overallAesthetic": "2-3 sentences describing the complete brand identity feel, style direction, and visual personality"
}`,
            },
            ...imageContent,
          ],
        },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 1800,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return null;
    return JSON.parse(content) as BrandVisualDNA;
  } catch {
    return null;
  }
}

/**
 * Uses GPT-4o to design a unified campaign visual system — one specific visual spec per slide.
 * Each slide gets a DIFFERENT dominant color and layout from the brand palette.
 * Returns null on failure so callers fall back to static color rotation.
 */
export async function generateCampaignVisualSystem(
  brandName: string,
  palette: Array<{ hex: string; name: string }>,
  dna: BrandVisualDNA,
  slides: Array<{ index: number; copy: string }>,
): Promise<CampaignVisualSystem | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || !slides.length) return null;

  try {
    const client = new OpenAI({ apiKey, timeout: 10_000 });

    const paletteStr = palette.map(c => `${c.name} (${c.hex})`).join(', ');
    const slideList = slides.map(s => `Slide ${s.index + 1}: "${s.copy}"`).join('\n');
    const mascotBlock = dna.brandMascot && dna.brandMascot !== 'none'
      ? `\nBRAND MASCOT (MUST appear in EVERY slide — never alter its appearance):\n${dna.brandMascot}\n`
      : '';

    const response = await client.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'user',
          content: `You are the creative director designing a professional social media carousel campaign for ${brandName}.

Full brand palette: ${paletteStr}
${mascotBlock}
Brand Visual DNA:
- Illustration style: ${dna.illustrationStyle}
- Color usage: ${dna.colorUsage}
- Composition patterns: ${dna.compositionPatterns.slice(0, 3).join(' | ')}
- Recurring elements: ${dna.recurringElements.slice(0, 5).join(', ')}
- Logo treatment: ${dna.logoTreatment}
- Overall aesthetic: ${dna.overallAesthetic}

Campaign slides:
${slideList}

Design requirements:
1. Use colors AS THE BRAND ACTUALLY USES THEM — the dominant brand color should appear in 50-60% of slides. Secondary colors appear in remaining slides. Accent colors for highlights only. Also use supplementary colors visible in brand examples.
2. All slides MUST share the EXACT same illustration style (from the DNA above)
3. Vary LAYOUT and COMPOSITION between slides — not just color. Use diagonal splits, horizontal splits, full bleed, editorial white, etc.
4. Each slide layout must be inspired by the brand's composition patterns from the DNA
${mascotBlock ? '5. The brand mascot MUST appear in EVERY slide with the EXACT same appearance — same species, same body color, same clothing colors and style, same proportions, same art style. Only vary the pose/action to match each slide\'s content. NEVER redesign the mascot.' : '5. If the brand has a character or mascot, it MUST appear in the same exact form in every slide.'}
6. Be very specific with color hex values — this will be fed directly to an image generation AI
7. Follow the brand's existing design language — do not invent new visual approaches that don't exist in the brand DNA
8. illustrationFocus for EVERY slide MUST feature the brand mascot/character (if one exists) doing something relevant to the slide's message

Return JSON:
{
  "campaignAesthetic": "one sentence defining the unified campaign visual identity",
  "consistentElements": ["4-5 specific visual elements present in EVERY slide for cohesion — these must match the brand's recurring elements${mascotBlock ? '. FIRST element must be the brand mascot with exact description' : ''}"],
  "slides": [
    {
      "slideIndex": 0,
      "dominantColor": "#exact-hex-from-palette — use brand primary for most slides, vary strategically",
      "secondaryColor": "#exact-hex-from-palette — supporting color for accents and secondary zones",
      "layout": "very specific: e.g. 'Left 55%: solid #003b8f background with large white flat-2D car illustration. Right 45%: white #FFFFFF with bold dark headline top-aligned, subtext below'",
      "illustrationFocus": "specific subject to illustrate — MUST include the brand mascot${mascotBlock ? ' (the character described above)' : ''} doing something related to the slide message",
      "textPlacement": "exact text hierarchy and position",
      "mood": "single mood word",
      "backgroundTreatment": "precise background specification"
    }
  ]
}`,
        },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 2000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return null;
    const result = JSON.parse(content) as CampaignVisualSystem;
    if (!Array.isArray(result.slides) || !result.slides.length) return null;
    return result;
  } catch {
    return null;
  }
}
