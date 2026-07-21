import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const maxDuration = 60;

function getSupabaseWithJwt(jwt: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return null;
  return createClient(url, serviceKey);
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const jwt = authHeader.replace('Bearer ', '').trim();

    // Prefer service role for storage (no RLS path issues), fall back to user JWT
    const adminClient = getSupabaseAdmin();
    const contentType = req.headers.get('content-type') || '';

    let brandId: string;
    let userId: string;
    let imageUrl: string;
    let storagePath: string;
    let fileName: string;
    let brandName: string;

    if (contentType.includes('multipart/form-data')) {
      if (!jwt) {
        return NextResponse.json({ error: 'Authorization header required' }, { status: 401 });
      }

      const formData = await req.formData();
      brandId = formData.get('brandId') as string;
      brandName = (formData.get('brandName') as string) || 'Brand';
      const file = formData.get('file') as File;

      if (!brandId || !file) {
        return NextResponse.json({ error: 'brandId and file required' }, { status: 400 });
      }

      // Resolve userId from JWT
      const userClient = getSupabaseWithJwt(jwt);
      const { data: { user }, error: authErr } = await userClient.auth.getUser();
      if (authErr || !user) {
        return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
      }
      userId = user.id;

      fileName = file.name;
      const ext = fileName.split('.').pop() ?? 'png';
      storagePath = `brand-assets/${brandId}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;

      const buffer = Buffer.from(await file.arrayBuffer());

      // Upload with admin client if available, otherwise user JWT client
      const storageClient = adminClient ?? userClient;
      const { error: uploadErr } = await storageClient.storage
        .from('content-assets')
        .upload(storagePath, buffer, { contentType: file.type, upsert: false });

      if (uploadErr) {
        return NextResponse.json({ error: `Storage: ${uploadErr.message}` }, { status: 500 });
      }

      const { data: urlData } = storageClient.storage.from('content-assets').getPublicUrl(storagePath);
      imageUrl = urlData.publicUrl;
    } else {
      if (!jwt) {
        return NextResponse.json({ error: 'Authorization header required' }, { status: 401 });
      }

      const userClient = getSupabaseWithJwt(jwt);
      const { data: { user }, error: authErr } = await userClient.auth.getUser();
      if (authErr || !user) {
        return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
      }

      const body = await req.json();
      brandId = body.brandId;
      userId = user.id;
      imageUrl = body.imageUrl;
      storagePath = body.storagePath || '';
      fileName = body.fileName || 'Asset';
      brandName = body.brandName || 'Brand';

      if (!brandId || !imageUrl) {
        return NextResponse.json({ error: 'brandId and imageUrl required' }, { status: 400 });
      }
    }

    // Optional AI classification
    let assetType = 'illustration';
    let assetName = fileName.replace(/\.[^.]+$/, '');
    let assetDescription = '';

    try {
      if (process.env.OPENAI_API_KEY) {
        const { classifyAsset } = await import('@/lib/composition/asset-service');
        const classification = await classifyAsset(imageUrl, brandName);
        assetType = classification.type;
        assetName = classification.name;
        assetDescription = classification.description;
      }
    } catch (err) {
      console.warn('[brand-assets] classification skipped:', err instanceof Error ? err.message : 'unknown');
    }

    // Insert with admin client if available (bypasses RLS), otherwise user JWT (relies on RLS)
    const dbClient = adminClient ?? getSupabaseWithJwt(req.headers.get('authorization')!.replace('Bearer ', ''));
    const { data: asset, error: insertErr } = await dbClient
      .from('brand_asset_library')
      .insert({
        brand_id: brandId,
        user_id: userId,
        asset_type: assetType,
        name: assetName,
        description: assetDescription || null,
        storage_path: storagePath || `brand-assets/${brandId}/${Date.now()}.png`,
        public_url: imageUrl,
        has_transparency: true,
        is_primary: false,
        suggested_positions: ['center'],
        tags: [],
      })
      .select()
      .single();

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    return NextResponse.json({ asset });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error registering asset';
    console.error('[brand-assets] error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const brandId = req.nextUrl.searchParams.get('brandId');
  if (!brandId) {
    return NextResponse.json({ error: 'brandId required' }, { status: 400 });
  }

  const authHeader = req.headers.get('authorization') || '';
  const jwt = authHeader.replace('Bearer ', '').trim();
  if (!jwt) {
    return NextResponse.json({ error: 'Authorization header required' }, { status: 401 });
  }

  try {
    const client = getSupabaseAdmin() ?? getSupabaseWithJwt(jwt);
    const { data, error } = await client
      .from('brand_asset_library')
      .select('*')
      .eq('brand_id', brandId)
      .eq('is_active', true)
      .order('asset_type')
      .order('is_primary', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ assets: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
