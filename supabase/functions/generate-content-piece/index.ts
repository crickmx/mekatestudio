import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import OpenAI from "npm:openai@4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function buildBrandContext(brand: Record<string, unknown>, secondary?: Record<string, unknown>[]): string {
  const files = (brand.brand_files as Array<{ url: string; filename: string }> | null) ?? [];
  const palette = (brand.color_palette as Array<{ hex: string; name: string; role: string }> | null) ?? [];
  const lines = [
    `MARCA PRINCIPAL: ${brand.name}`,
    brand.tagline ? `Tagline: "${brand.tagline}"` : "",
    brand.mission ? `Misión: ${brand.mission}` : "",
    brand.tone ? `Tono: ${brand.tone}` : "",
    Array.isArray(brand.adjectives) && brand.adjectives.length ? `Adjetivos: ${(brand.adjectives as string[]).join(", ")}` : "",
    brand.visual_style ? `Estilo visual: ${brand.visual_style}` : "",
    brand.primary_color ? `Color principal: ${brand.primary_color}` : "",
    brand.secondary_color ? `Color secundario: ${brand.secondary_color}` : "",
    palette.length ? `Paleta: ${palette.map(c => `${c.name} ${c.hex}`).join(", ")}` : "",
    brand.font_primary ? `Tipografía: ${brand.font_primary}` : "",
    Array.isArray(brand.services) && brand.services.length ? `Servicios: ${(brand.services as string[]).join(", ")}` : "",
    brand.contact_phone ? `Teléfono: ${brand.contact_phone}` : "",
    brand.contact_whatsapp ? `WhatsApp: ${brand.contact_whatsapp}` : "",
    brand.contact_email ? `Email: ${brand.contact_email}` : "",
    brand.contact_website ? `Web: ${brand.contact_website}` : "",
    brand.logo_url ? `Logo: ${brand.logo_url}` : "",
    files.length ? `Archivos de marca disponibles:\n${files.slice(0, 8).map(f => `  - ${f.filename}: ${f.url}`).join("\n")}` : "",
  ].filter(Boolean);

  if (secondary?.length) {
    lines.push("");
    lines.push("MARCAS SECUNDARIAS (CO-BRANDING):");
    secondary.forEach(b => {
      lines.push(`- ${b.name}${b.tagline ? ` | "${b.tagline}"` : ""}${b.tone ? ` | Tono: ${b.tone}` : ""}`);
    });
  }
  return lines.join("\n");
}

function buildMemoryContext(memory: Array<{ type: string; title: string; content: string }>): string {
  if (!memory.length) return "";
  const approved = memory.filter(m => m.type === "approved_design" || m.type === "approved_copy").slice(0, 5);
  const rejected = memory.filter(m => m.type === "rejected_design" || m.type === "rejected_copy").slice(0, 3);
  const lines = ["MEMORIA HISTÓRICA DE LA MARCA:"];
  if (approved.length) {
    lines.push("Contenido aprobado anteriormente:");
    approved.forEach(m => lines.push(`  ✓ ${m.title}: ${m.content.substring(0, 120)}...`));
  }
  if (rejected.length) {
    lines.push("Contenido rechazado (EVITAR):");
    rejected.forEach(m => lines.push(`  ✗ ${m.title}: ${m.content.substring(0, 80)}...`));
  }
  return lines.join("\n");
}

type Format = { network: string; format: string; dimensions: string; isCarousel?: boolean };

function buildCarouselInstructions(formats: Format[]): string {
  const carousels = formats.filter(f => f.isCarousel);
  if (!carousels.length) return "";
  return `
MODO CARRUSEL REQUERIDO:
Genera entre 5 y 8 slides para carrusel. Cada slide DEBE tener:
- slide 1: Hook impactante (frase que detenga el scroll)
- slides 2-N-1: Contenido con valor, una idea por slide
- slide final: CTA claro y directo
Formato del campo "slides": array de objetos { index, copy, imagePrompt, hook? }
copy de cada slide: máx 50 palabras
imagePrompt: descripción detallada para generar imagen específica del slide`;
}

function buildNetworkInstructions(networks: string[], formats: Format[]): string {
  const lines = ["REDES Y FORMATOS SOLICITADOS:"];
  formats.forEach(f => {
    lines.push(`  - ${f.network.toUpperCase()} ${f.format} (${f.dimensions})${f.isCarousel ? " [CARRUSEL]" : ""}`);
  });
  const networkNotes: Record<string, string> = {
    instagram: "Instagram: copy ≤2200 chars, emojis estratégicos, 20-30 hashtags relevantes",
    facebook: "Facebook: copy más largo, pregunta al inicio para engagement, 3-5 hashtags",
    linkedin: "LinkedIn: tono profesional, insights del sector, copy_linkedin específico, ≤3 hashtags",
    tiktok: "TikTok: copy ultra corto, hook en primera línea, tendencias",
    x: "X/Twitter: copy ≤280 chars, directo, 1-3 hashtags trending",
  };
  networks.forEach(n => { if (networkNotes[n]) lines.push(`  ${networkNotes[n]}`); });
  return lines.join("\n");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const openaiKey = Deno.env.get("OPENAI_API_KEY");

    if (!openaiKey) {
      return new Response(JSON.stringify({ error: "OPENAI_API_KEY no configurada." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify caller JWT
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) {
      return new Response(JSON.stringify({ error: "No autorizado." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "No autorizado." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { topic, objective, primaryBrand, secondaryBrands, robot, networks, formats, campaignContext, memory, extraInstructions } = body;

    if (!primaryBrand?.id || !robot?.id || !networks?.length || !formats?.length || !topic?.trim() || !objective?.trim()) {
      return new Response(JSON.stringify({ error: "Faltan campos requeridos." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const brandContext = buildBrandContext(primaryBrand, secondaryBrands);
    const memoryContext = buildMemoryContext(memory ?? []);
    const carouselInstructions = buildCarouselInstructions(formats);
    const networkInstructions = buildNetworkInstructions(networks, formats);

    const nonCarouselFormats: Format[] = (formats as Format[]).filter(f => !f.isCarousel);
    const imagePromptsSkeleton = JSON.stringify(
      nonCarouselFormats.map(f => ({
        network: f.network,
        format: f.format,
        dimensions: f.dimensions,
        prompt: `RELLENA AQUÍ: DISEÑO SPLIT-LAYOUT para ${f.network} ${f.format} (${f.dimensions}) sobre el tema.`,
      })),
      null, 2,
    );

    const brandDocs = (primaryBrand.design_documents as Array<{ name: string; description?: string; url?: string; mime_type?: string; public_url?: string }>) ?? [];
    const designDocImages = brandDocs
      .filter(d => d.mime_type?.startsWith("image/"))
      .map(d => d.public_url ?? d.url ?? "")
      .filter((u): u is string => Boolean(u));
    const designDocsContext = brandDocs.length
      ? `DOCUMENTOS DE INSPIRACIÓN DE MARCA:\n${brandDocs.map(d => `- ${d.name}${d.description ? ": " + d.description : ""}`).join("\n")}\n${designDocImages.length ? `Se adjuntan ${designDocImages.length} imagen(es) de referencia visual de la marca.` : ""}`
      : "";

    const systemPrompt = `Eres una agencia creativa profesional de contenido digital.
Generas contenido completo, listo para publicar, basado en la identidad de marca proporcionada.
${designDocImages.length ? `\nIMPORTANTE — IMÁGENES DE REFERENCIA VISUAL DE MARCA ADJUNTAS:
- ANALIZA en detalle el estilo visual, personajes, mascotas, layout, tipografía, paleta de colores y composición de las imágenes de referencia.
- Si la marca usa un personaje o mascota (ej: elefante 3D, animal animado, personaje ilustrado), los imagePrompts DEBEN describir ese MISMO personaje con exactamente el mismo estilo visual — mismos colores, mismas proporciones, mismo acabado (3D, ilustrado, etc.) — SIN REINTERPRETAR NI REDISEÑAR.
- Preserva fielmente: estilo de render, rasgos del personaje, paleta cromática, accesorios, ropa y pose familiar al personaje de la marca.` : ""}

REGLAS ABSOLUTAS:
1. SIEMPRE generar copy completo + imágenes — nunca solo texto.
2. SIEMPRE respetar el tono, colores y estilo de la marca.
3. SIEMPRE incluir CTA, hashtags y alt_text.
4. Responde ÚNICAMENTE con JSON válido según el schema solicitado.
5. El campo "imagePrompts" DEBE contener EXACTAMENTE ${nonCarouselFormats.length} entrada(s), una por cada formato listado en el skeleton.

REGLAS PARA imagePrompts:
- Rellena el campo "prompt" de CADA entrada del skeleton con una descripción visual concreta.
- ${designDocImages.length ? "REPLICA FIELMENTE el estilo de las imágenes de referencia adjuntas: mismo personaje/mascota (mismos rasgos, colores, estilo de render), misma composición y tipografía. Si hay mascota descríbela con exactitud — mismo animal, mismo estilo de render (3D realista / 2D flat / etc.), mismos colores, misma ropa/accesorios, postura que transmita el mensaje del contenido." : `Diseña una composición visual profesional apropiada para redes sociales. Usa la paleta de la marca (${primaryBrand.primary_color || "#003087"}${primaryBrand.secondary_color ? ", " + primaryBrand.secondary_color : ""}) de manera creativa — puede ser como acento, elemento gráfico o área parcial del fondo, NO necesariamente como fondo total. Sigue el estilo: ${primaryBrand.visual_style || "moderno, limpio, profesional"}.`}
- NO cambies network/format/dimensions — sólo rellena el campo "prompt".
- El nombre de marca y datos de contacto SE AGREGAN AUTOMÁTICAMENTE — no los incluyas.
- Textos en imagen SIEMPRE en ESPAÑOL. Las palabras NUNCA se deben dividir con guión al hacer salto de línea — cada palabra debe aparecer completa.

REGLAS PARA slides[].imagePrompt:
- Cada slide DEBE tener su propio imagePrompt único y específico a su copy.
- ${designDocImages.length ? "MISMO personaje/mascota y estilo de las imágenes de referencia en TODOS los slides — mismos rasgos, mismos colores, misma técnica de render. Solo varía la pose o expresión para reflejar el mensaje del slide." : "Composición visual coherente con el estilo de la marca. Varía el enfoque visual en cada slide pero mantén la misma paleta y estilo."}
- Consistencia visual entre todos los slides.

${robot.master_prompt ? `INSTRUCCIONES DEL ROBOT "${robot.name}":\n${robot.master_prompt}` : ""}`;

    const userPrompt = `${brandContext}
${designDocsContext ? "\n" + designDocsContext + "\n" : ""}
${memoryContext ? memoryContext + "\n" : ""}
TEMA DEL CONTENIDO: ${topic}
OBJETIVO: ${objective}
${campaignContext ? `CONTEXTO DE CAMPAÑA: ${campaignContext}` : ""}
${extraInstructions ? `INSTRUCCIONES ADICIONALES: ${extraInstructions}` : ""}

${networkInstructions}
${carouselInstructions}

ENTREGABLES REQUERIDOS (devuelve exactamente este JSON — rellena los campos indicados):
{
  "copyMain": "copy principal completo y listo para publicar",
  "copyShort": "versión corta/caption (máx 150 chars)",
  "copyLinkedin": "versión para LinkedIn con tono profesional (solo si linkedin está en redes)",
  "hashtags": ["hashtag1", "hashtag2", ...],
  "cta": "call to action específico y accionable",
  "altText": "descripción de la imagen para accesibilidad (máx 100 chars)",
  "imagePrompts": ${imagePromptsSkeleton},
  "slides": [],
  "brandContextUsed": "resumen de 1 línea de qué activos de marca se usaron"
}

CRÍTICO: imagePrompts ya tiene ${nonCarouselFormats.length} entrada(s) pre-definida(s). Rellena el campo "prompt" de cada una sin modificar network/format/dimensions.`;

    const openai = new OpenAI({ apiKey: openaiKey });
    const model = Deno.env.get("OPENAI_MODEL") ?? "gpt-4.1";

    type UserContentPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string; detail: "low" } };
    const safeVisionUrls = designDocImages.filter(url => {
      try { return new URL(url).protocol === "https:"; } catch { return false; }
    });
    const userContent: string | UserContentPart[] = safeVisionUrls.length
      ? [
          { type: "text", text: userPrompt },
          ...safeVisionUrls.slice(0, 4).map(url => ({
            type: "image_url" as const,
            image_url: { url, detail: "low" as const },
          })),
        ]
      : userPrompt;

    const response = await openai.chat.completions.create({
      model,
      max_tokens: 4000,
      temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
    });

    const rawContent = (response.choices[0]?.message?.content ?? "").trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "");

    const parsed = JSON.parse(rawContent);

    // Guarantee one imagePrompt per non-carousel format
    const existingPrompts: Array<{ network: string; format: string; dimensions: string; prompt: string }> = parsed.imagePrompts ?? [];
    parsed.imagePrompts = nonCarouselFormats.map(f => {
      const found = existingPrompts.find(p => p.network === f.network && p.format === f.format);
      if (found?.prompt && !found.prompt.startsWith("RELLENA AQUÍ")) return found;
      return {
        network: f.network,
        format: f.format,
        dimensions: f.dimensions,
        prompt: `DISEÑO SPLIT-LAYOUT: Mitad izquierda fondo sólido ${primaryBrand.primary_color || "#cc0000"} con texto bold blanco en español sobre "${topic}". Mitad derecha visual fotográfico profesional relevante. Estilo ${primaryBrand.visual_style || "profesional, moderno"}. Colores: ${primaryBrand.primary_color || "#cc0000"}${primaryBrand.secondary_color ? " y " + primaryBrand.secondary_color : ""}.`,
      };
    });

    return new Response(JSON.stringify({
      result: parsed,
      brandContext,
      model: response.model,
      inputTokens: response.usage?.prompt_tokens,
      outputTokens: response.usage?.completion_tokens,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al generar contenido.";
    console.error("[generate-content-piece]", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
