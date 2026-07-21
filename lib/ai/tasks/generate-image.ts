import { generateImage, IMAGE_MODEL } from '../openai-client';
import { buildImagePrompt } from '../prompts/image-prompts';
import { createClient } from '@supabase/supabase-js';

export interface GenerateAndUploadImageResult {
  publicUrl: string;
  storagePath: string;
  revisedPrompt?: string;
}

async function uploadToSupabaseStorage(
  imageUrl: string,
  path: string,
): Promise<{ publicUrl: string; storagePath: string }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Supabase service role key not configured for image uploads.');
  }

  const client = createClient(supabaseUrl, serviceRoleKey);

  let imageBuffer: ArrayBuffer;
  if (imageUrl.startsWith('data:')) {
    const base64 = imageUrl.split(',')[1];
    if (!base64) throw new Error('Invalid base64 image data');
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    imageBuffer = bytes.buffer;
  } else {
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) throw new Error('Failed to fetch generated image from OpenAI.');
    imageBuffer = await imageResponse.arrayBuffer();
  }

  const { error: uploadError } = await client.storage
    .from('ai-generated-images')
    .upload(path, imageBuffer, {
      contentType: 'image/png',
      upsert: false,
    });

  if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`);

  const { data: urlData } = client.storage
    .from('ai-generated-images')
    .getPublicUrl(path);

  return { publicUrl: urlData.publicUrl, storagePath: path };
}

export async function generateAndUploadImageTask(
  purpose: string,
  description: string,
  imageStyle: string,
  siteContext: string,
  siteId: string,
): Promise<GenerateAndUploadImageResult> {
  const prompt = buildImagePrompt(purpose, description, imageStyle, siteContext);

  const generated = await generateImage(prompt, { size: '1536x1024', quality: 'medium' });

  const fileName = `${siteId}/${purpose}-${Date.now()}.png`;
  const uploaded = await uploadToSupabaseStorage(generated.url, fileName);

  return {
    publicUrl: uploaded.publicUrl,
    storagePath: uploaded.storagePath,
    revisedPrompt: generated.revisedPrompt,
  };
}

export { IMAGE_MODEL };
