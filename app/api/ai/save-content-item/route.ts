import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const maxDuration = 30;

// Server-side client: uses service_role when available, falls back to anon
// Anon is sufficient because save/update use SECURITY DEFINER RPCs (GRANT TO anon)
function getDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// GET — fetch all content_items for a user via SECURITY DEFINER RPC (bypasses RLS)
export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get('user_id');
    if (!userId) return NextResponse.json({ error: 'user_id requerido.' }, { status: 400 });

    const db = getDb();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (db as any).rpc('get_content_items', { p_user_id: userId });

    if (error) {
      console.error('[content-items GET] rpc error:', error.code, error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ items: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


// POST — create a new content_item row via save_content_item RPC
export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !anonKey) {
      return NextResponse.json({ error: 'Supabase no configurado.' }, { status: 500 });
    }

    const body = await req.json();
    if (!body.user_id) {
      return NextResponse.json({ error: 'user_id requerido.' }, { status: 400 });
    }

    const db = getDb();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: newId, error } = await (db as any).rpc('save_content_item', {
      p_user_id: body.user_id,
      p_primary_brand_id: body.primary_brand_id ?? null,
      p_secondary_brands: body.secondary_brands ?? [],
      p_title: body.title ?? '',
      p_topic: body.topic ?? '',
      p_objective: body.objective ?? '',
      p_networks: body.networks ?? [],
      p_formats: body.formats ?? [],
      p_final_copy: body.final_copy ?? '',
      p_short_copy: body.short_copy ?? '',
      p_linkedin_copy: body.linkedin_copy ?? '',
      p_hashtags: body.hashtags ?? [],
      p_cta: body.cta ?? '',
      p_alt_text: body.alt_text ?? '',
      p_carousel_slides: body.carousel_slides ?? [],
      p_robot_id: body.robot_id ?? null,
      p_robot_used: body.robot_used ?? '',
      p_output: body.output ?? {},
      p_approval_status: body.approval_status ?? 'draft',
    });

    if (error) {
      console.error('[save-content-item POST] rpc error:', error.code, error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ id: newId ?? null });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al guardar.';
    console.error('[save-content-item POST] unexpected:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PATCH — update generated_images or just approval_status via SECURITY DEFINER RPCs
export async function PATCH(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !anonKey) {
      return NextResponse.json({ error: 'Supabase no configurado.' }, { status: 500 });
    }

    const body = await req.json() as { id: string; user_id: string; generated_images?: unknown[]; approval_status?: string };
    if (!body.id || !body.user_id) {
      return NextResponse.json({ error: 'id y user_id requeridos.' }, { status: 400 });
    }

    const db = getDb();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sb = db as any;

    if (body.generated_images !== undefined) {
      // Full image update
      const { error } = await sb.rpc('update_content_item_images', {
        p_id: body.id,
        p_user_id: body.user_id,
        p_generated_images: Array.isArray(body.generated_images) ? body.generated_images : [],
        p_approval_status: body.approval_status ?? 'draft',
      });
      if (error) {
        console.error('[save-content-item PATCH] images rpc error:', error.code, error.message);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    } else {
      // Status-only update
      const { error } = await sb.rpc('update_content_item_status', {
        p_id: body.id,
        p_user_id: body.user_id,
        p_status: body.approval_status ?? 'draft',
      });
      if (error) {
        console.error('[save-content-item PATCH] status rpc error:', error.code, error.message);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al actualizar.';
    console.error('[save-content-item PATCH] unexpected:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
