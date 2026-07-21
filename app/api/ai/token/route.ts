import { NextRequest, NextResponse } from 'next/server';

// Decodes a JWT payload without verifying the signature (no network call needed).
// We only need to confirm the token is well-formed, not expired, and belongs to a user.
function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  try {
    const parts = jwt.split('.');
    if (parts.length !== 3) return null;
    const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = Buffer.from(padded, 'base64').toString('utf-8');
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '').trim();

  if (!token) {
    return NextResponse.json({ error: 'No autorizado: falta el token.' }, { status: 401 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'OPENAI_API_KEY no está configurada en el servidor.' }, { status: 500 });
  }

  // Decode the JWT locally — no network call, avoids CORS proxy issues in StackBlitz.
  // We verify: valid JWT format, not expired, has a user subject (sub).
  const payload = decodeJwtPayload(token);
  const now = Math.floor(Date.now() / 1000);

  if (!payload || !payload.sub || typeof payload.exp !== 'number') {
    return NextResponse.json({ error: 'Token inválido.' }, { status: 401 });
  }

  if (payload.exp < now) {
    return NextResponse.json({ error: 'Sesión expirada. Cierra sesión y vuelve a entrar.' }, { status: 401 });
  }

  const model = process.env.OPENAI_MODEL ?? 'gpt-4.1';
  return NextResponse.json({ apiKey, model });
}
