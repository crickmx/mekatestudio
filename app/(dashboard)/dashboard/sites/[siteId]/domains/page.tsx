'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Globe, Plus, Trash2, RefreshCw, Copy, CheckCircle2,
  Clock, XCircle, AlertTriangle, Shield, Star, StarOff, ChevronDown, ChevronUp,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { normalizeDomain, isValidDomain, isReservedDomain } from '@/lib/domain/utils';
import { toast } from 'sonner';
import type { Site } from '@/lib/supabase/types';

interface SiteDomain {
  id: string;
  site_id: string;
  domain: string;
  normalized_domain: string;
  is_primary: boolean;
  status: 'pending' | 'verified' | 'failed' | 'disabled';
  verification_token: string;
  verified_at: string | null;
  ssl_status: 'pending' | 'active' | 'failed' | 'not_applicable';
  created_at: string;
}

const STATUS_CONFIG = {
  pending:  { label: 'Pendiente',    icon: Clock,         cls: 'badge-pending' },
  verified: { label: 'Verificado',   icon: CheckCircle2,  cls: 'badge-published' },
  failed:   { label: 'Falló',        icon: XCircle,       cls: 'badge-failed' },
  disabled: { label: 'Deshabilitado',icon: AlertTriangle, cls: 'badge-draft' },
} as const;

function StatusBadge({ status }: { status: SiteDomain['status'] }) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  return (
    <span className={`${cfg.cls} flex-shrink-0`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

function DnsInstructions({ domain, token, expanded, onToggle }: {
  domain: string; token: string; expanded: boolean; onToggle: () => void;
}) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || process.env.NEXT_PUBLIC_BASE_URL?.replace(/^https?:\/\//, '') || 'tu-plataforma.com';
  const cnameTarget = process.env.NEXT_PUBLIC_PLATFORM_CNAME_TARGET || platformDomain;
  const aRecordIp = process.env.NEXT_PUBLIC_PLATFORM_A_RECORD_IP || '';
  const isWww = domain.startsWith('www.');
  const bare = domain.replace(/^www\./, '');
  const copy = (text: string) => navigator.clipboard.writeText(text).then(() => toast.success('Copiado'));

  return (
    <div className="mt-3 border border-gray-100 rounded-xl overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-sm font-semibold text-gray-600"
      >
        <span className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-gray-400" />
          Ver instrucciones DNS
        </span>
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>
      {expanded && (
        <div className="p-4 space-y-4 bg-white text-sm">
          <div>
            <p className="font-semibold text-gray-800 mb-2">1. Registro TXT de verificación</p>
            <p className="text-xs text-gray-400 mb-2">Agrega este registro TXT en tu proveedor de DNS:</p>
            <div className="space-y-2">
              <DnsRow label="Tipo" value="TXT" onCopy={() => copy('TXT')} />
              <DnsRow label="Nombre" value={bare} onCopy={() => copy(bare)} />
              <DnsRow label="Valor" value={`aiwebsiteos-verification=${token}`} onCopy={() => copy(`aiwebsiteos-verification=${token}`)} />
              <DnsRow label="TTL" value="3600" />
            </div>
          </div>
          <div>
            <p className="font-semibold text-gray-800 mb-2">2. Apuntar dominio a la plataforma</p>
            {isWww ? (
              <>
                <p className="text-xs text-gray-400 mb-2">Para <strong>www.{bare}</strong> agrega un registro CNAME:</p>
                <div className="space-y-2">
                  <DnsRow label="Tipo" value="CNAME" onCopy={() => copy('CNAME')} />
                  <DnsRow label="Nombre" value="www" onCopy={() => copy('www')} />
                  <DnsRow label="Destino" value={cnameTarget} onCopy={() => copy(cnameTarget)} />
                  <DnsRow label="TTL" value="3600" />
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-gray-400 mb-2">Para el dominio raíz <strong>{bare}</strong>:</p>
                {aRecordIp ? (
                  <div className="space-y-2">
                    <DnsRow label="Tipo" value="A" onCopy={() => copy('A')} />
                    <DnsRow label="Nombre" value="@" onCopy={() => copy('@')} />
                    <DnsRow label="IP" value={aRecordIp} onCopy={() => copy(aRecordIp)} />
                    <DnsRow label="TTL" value="3600" />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <DnsRow label="Tipo" value="CNAME / ALIAS" />
                    <DnsRow label="Nombre" value="@" />
                    <DnsRow label="Destino" value={cnameTarget} onCopy={() => copy(cnameTarget)} />
                    <p className="text-xs text-orange-500 mt-1">Nota: algunos proveedores no permiten CNAME en el dominio raíz. Usa ALIAS o ANAME si está disponible.</p>
                  </div>
                )}
              </>
            )}
          </div>
          <p className="text-xs text-gray-400 pt-2 border-t border-gray-50">
            Los cambios de DNS pueden tardar hasta 48 horas en propagarse. Una vez hecho, usa el botón &ldquo;Verificar&rdquo; para confirmar.
          </p>
        </div>
      )}
    </div>
  );
}

function DnsRow({ label, value, onCopy }: { label: string; value: string; onCopy?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 bg-gray-50 rounded-xl px-3 py-2.5">
      <span className="text-xs text-gray-400 w-16 flex-shrink-0">{label}</span>
      <code className="text-xs text-gray-800 font-mono flex-1 truncate">{value}</code>
      {onCopy && (
        <button onClick={onCopy} className="text-gray-400 hover:text-gray-600 flex-shrink-0 p-1 hover:bg-gray-200 rounded-lg transition-colors">
          <Copy className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

export default function DomainsPage() {
  const { siteId } = useParams<{ siteId: string }>();
  const supabase = createClient();
  const [site, setSite] = useState<Site | null>(null);
  const [domains, setDomains] = useState<SiteDomain[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [domainError, setDomainError] = useState('');
  const [verifying, setVerifying] = useState<string | null>(null);
  const [expandedDns, setExpandedDns] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: siteData } = await (supabase as any).from('sites').select('*').eq('id', siteId).maybeSingle();
    if (siteData) setSite(siteData as Site);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: domainsData } = await (supabase as any).from('site_domains').select('*').eq('site_id', siteId).order('created_at', { ascending: true });
    setDomains((domainsData ?? []) as SiteDomain[]);
    setLoading(false);
  }, [siteId, supabase]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const validateDomain = (raw: string) => {
    if (!raw) return '';
    const n = normalizeDomain(raw);
    if (!isValidDomain(n)) return 'Formato de dominio inválido (ej. ejemplo.com o www.ejemplo.com)';
    if (isReservedDomain(n)) return 'Este dominio está reservado';
    return '';
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateDomain(newDomain);
    if (err) { setDomainError(err); return; }
    const normalized = normalizeDomain(newDomain);
    const exists = domains.some(d => d.normalized_domain === normalized);
    if (exists) { setDomainError('Este dominio ya está agregado'); return; }
    setAdding(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase as any).from('site_domains').insert({
        site_id: siteId, domain: newDomain.trim(), normalized_domain: normalized,
        is_primary: domains.length === 0, status: 'pending',
      });
      if (error) {
        if (error.message?.includes('unique')) toast.error('Este dominio ya está en uso por otro sitio');
        else toast.error(error.message || 'Error al agregar dominio');
        return;
      }
      toast.success('Dominio agregado. Configura el DNS y luego verifica.');
      setNewDomain('');
      setDomainError('');
      await fetchData();
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (d: SiteDomain) => {
    if (!confirm(`¿Eliminar el dominio "${d.domain}"?`)) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('site_domains').delete().eq('id', d.id);
    toast.success('Dominio eliminado');
    await fetchData();
  };

  const handleSetPrimary = async (d: SiteDomain) => {
    if (d.status !== 'verified') { toast.error('Solo se puede marcar como principal un dominio verificado'); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('site_domains').update({ is_primary: false }).eq('site_id', siteId);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('site_domains').update({ is_primary: true }).eq('id', d.id);
    toast.success('Dominio principal actualizado');
    await fetchData();
  };

  const handleVerify = async (d: SiteDomain) => {
    setVerifying(d.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { toast.error('Sesión expirada'); return; }
      const res = await fetch(`/api/sites/${siteId}/domains/${d.id}/verify`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const json = await res.json();
      if (res.ok && json.verified) {
        toast.success('Dominio verificado correctamente');
        await fetchData();
      } else if (json.manualAllowed) {
        if (confirm('No se pudo verificar automáticamente por DNS. ¿Marcar como verificado manualmente? (Solo para pruebas)')) {
          const res2 = await fetch(`/api/sites/${siteId}/domains/${d.id}/verify`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ manual: true }),
          });
          const json2 = await res2.json();
          if (json2.verified) { toast.success('Dominio marcado como verificado manualmente'); await fetchData(); }
          else toast.error(json2.error || 'Error');
        }
      } else {
        toast.error(json.error || 'No se encontró el registro TXT. Revisa tu configuración DNS.');
      }
    } catch {
      toast.error('Error al verificar el dominio');
    } finally {
      setVerifying(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#f5f5f5' }}>
        <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#F97316', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      <div className="bg-white border-b border-gray-100 px-8 py-5">
        <div className="flex items-center gap-3">
          <Link href={`/dashboard/sites/${siteId}`} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Dominios</h1>
            <p className="text-xs text-gray-400 mt-0.5">{site?.name}</p>
          </div>
        </div>
      </div>

      <div className="px-8 py-6 max-w-2xl space-y-5">
        {/* Add domain */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4 text-orange-400" />
            Agregar dominio personalizado
          </h2>
          <form onSubmit={handleAdd} className="space-y-3">
            <div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newDomain}
                  onChange={e => { setNewDomain(e.target.value); setDomainError(validateDomain(e.target.value)); }}
                  placeholder="ejemplo.com o www.ejemplo.com"
                  className={`flex-1 input-premium ${domainError ? 'border-red-300 focus:border-red-400 focus:ring-red-400/30' : ''}`}
                />
                <button
                  type="submit"
                  disabled={adding || !newDomain || !!domainError}
                  className="btn-primary text-sm"
                >
                  {adding ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Agregar
                </button>
              </div>
              {domainError && (
                <p className="text-xs text-red-500 mt-2 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                  {domainError}
                </p>
              )}
            </div>
            <p className="text-xs text-gray-400">
              Puedes agregar el dominio raíz (ejemplo.com) o con www (www.ejemplo.com). Se necesita verificar via DNS antes de que sea funcional.
            </p>
          </form>
        </div>

        {/* Domain list */}
        {domains.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(249,115,22,0.08)' }}>
              <Globe className="w-5 h-5 text-orange-400" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">Sin dominios personalizados</h3>
            <p className="text-sm text-gray-400 max-w-xs mx-auto">Tu sitio es accesible mediante la URL de plataforma. Agrega un dominio personalizado para publicarlo en tu propio dominio.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {domains.map(d => (
              <div key={d.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-bold text-gray-900">{d.normalized_domain}</span>
                      {d.is_primary && (
                        <span className="badge-verified">
                          <Star className="w-3 h-3 fill-current" />
                          Principal
                        </span>
                      )}
                      <StatusBadge status={d.status} />
                    </div>
                    {d.verified_at && (
                      <p className="text-xs text-gray-400 mt-1">
                        Verificado {new Date(d.verified_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {(d.status === 'pending' || d.status === 'failed') && (
                      <button
                        onClick={() => handleVerify(d)}
                        disabled={verifying === d.id}
                        className="flex items-center gap-1.5 text-xs font-semibold btn-secondary px-2.5 py-1.5"
                        style={{ fontSize: '11px' }}
                      >
                        <RefreshCw className={`w-3 h-3 ${verifying === d.id ? 'animate-spin' : ''}`} />
                        Verificar
                      </button>
                    )}
                    {d.status === 'verified' && !d.is_primary && (
                      <button
                        onClick={() => handleSetPrimary(d)}
                        title="Marcar como principal"
                        className="p-2 text-gray-400 hover:text-orange-500 hover:bg-orange-50 rounded-xl transition-colors"
                      >
                        <StarOff className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(d)}
                      title="Eliminar dominio"
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {(d.status === 'pending' || d.status === 'failed') && (
                  <DnsInstructions
                    domain={d.normalized_domain}
                    token={d.verification_token}
                    expanded={expandedDns === d.id}
                    onToggle={() => setExpandedDns(prev => prev === d.id ? null : d.id)}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* Info box */}
        <div className="rounded-2xl p-5 text-sm" style={{ background: 'rgba(249,115,22,0.06)', border: '1px solid rgba(249,115,22,0.15)' }}>
          <p className="font-bold text-orange-700 mb-2">Cómo funciona</p>
          <ol className="list-decimal list-inside space-y-1.5 text-xs text-orange-600">
            <li>Agrega tu dominio personalizado aquí</li>
            <li>Configura los registros DNS indicados en tu proveedor (GoDaddy, Namecheap, Cloudflare, etc.)</li>
            <li>Haz clic en &ldquo;Verificar&rdquo; para confirmar la propagación</li>
            <li>Marca un dominio como &ldquo;Principal&rdquo; para usarlo en URLs canónicas y SEO</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
