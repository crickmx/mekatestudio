import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function lookupTxtRecords(domain: string): Promise<string[]> {
  try {
    const dns = await import('node:dns/promises');
    const bare = domain.replace(/^www\./, '');
    const records = await dns.resolveTxt(bare);
    return records.flat();
  } catch {
    return [];
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { siteId: string; domainId: string } }
) {
  try {
    const token = req.headers.get('Authorization')?.replace('Bearer ', '').trim();
    if (!token) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

    // Verify site ownership
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: site } = await (supabase as any)
      .from('sites')
      .select('id, user_id')
      .eq('id', params.siteId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!site) return NextResponse.json({ error: 'Sitio no encontrado' }, { status: 404 });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: domainRow } = await (supabase as any)
      .from('site_domains')
      .select('*')
      .eq('id', params.domainId)
      .eq('site_id', params.siteId)
      .maybeSingle();

    if (!domainRow) return NextResponse.json({ error: 'Dominio no encontrado' }, { status: 404 });

    const expectedTxt = `aiwebsiteos-verification=${domainRow.verification_token}`;

    // Check if manual verification was requested
    let body: { manual?: boolean } = {};
    try { body = await req.json(); } catch { /* no body */ }

    if (body.manual) {
      // Manual verification fallback (for dev/testing only)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('site_domains').update({
        status: 'verified',
        verified_at: new Date().toISOString(),
      }).eq('id', params.domainId);

      return NextResponse.json({ verified: true, manual: true });
    }

    // Attempt DNS TXT lookup
    let txtRecords: string[] = [];
    let dnsAvailable = true;
    try {
      txtRecords = await lookupTxtRecords(domainRow.normalized_domain);
    } catch {
      dnsAvailable = false;
    }

    if (!dnsAvailable || txtRecords.length === 0) {
      return NextResponse.json({
        verified: false,
        manualAllowed: true,
        error: 'No se pudo consultar DNS en este entorno',
      });
    }

    const found = txtRecords.some(r => r.includes(expectedTxt) || r === expectedTxt);

    if (found) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('site_domains').update({
        status: 'verified',
        verified_at: new Date().toISOString(),
      }).eq('id', params.domainId);

      return NextResponse.json({ verified: true });
    }

    // Not found — mark as failed
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('site_domains').update({ status: 'failed' })
      .eq('id', params.domainId);

    return NextResponse.json({
      verified: false,
      manualAllowed: true,
      error: `Registro TXT no encontrado. Se esperaba: ${expectedTxt}`,
    });
  } catch (e) {
    console.error('[domain/verify]', e);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
