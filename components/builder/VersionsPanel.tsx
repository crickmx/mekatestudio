'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, RotateCcw, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Block } from '@/lib/blocks/types';

interface Version {
  id: string;
  blocks_snapshot: Block[];
  label: string;
  created_at: string;
}

interface VersionsPanelProps {
  pageId: string;
  onRestore: (blocks: Block[]) => void;
  onClose: () => void;
}

export function VersionsPanel({ pageId, onRestore, onClose }: VersionsPanelProps) {
  const supabase = createClient();
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const sb = supabase as unknown as { from: (t: string) => unknown };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (sb.from('page_versions') as any)
        .select('*')
        .eq('page_id', pageId)
        .order('created_at', { ascending: false })
        .limit(20);
      setVersions((data ?? []) as Version[]);
      setLoading(false);
    };
    load();
  }, [pageId, supabase]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-orange-500" />
          <span className="font-semibold text-gray-900 text-sm">Historial de versiones</span>
        </div>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 transition-colors">
          <X className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-5 h-5 border-2 border-orange-400 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        {!loading && versions.length === 0 && (
          <div className="text-center py-12 px-4">
            <Clock className="w-8 h-8 text-gray-200 mx-auto mb-2" />
            <p className="text-sm text-gray-500">Sin versiones guardadas</p>
            <p className="text-xs text-gray-400 mt-1">Las versiones se guardan automáticamente al editar.</p>
          </div>
        )}
        {versions.map((v, i) => (
          <motion.div
            key={v.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
            className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 border-b border-gray-50 group"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-700 truncate">{v.label || `Versión ${versions.length - i}`}</p>
              <p className="text-xs text-gray-400 mt-0.5">{formatDate(v.created_at)}</p>
              <p className="text-xs text-gray-300 mt-0.5">{Array.isArray(v.blocks_snapshot) ? v.blocks_snapshot.length : 0} bloques</p>
            </div>
            <button
              type="button"
              onClick={() => onRestore(v.blocks_snapshot as Block[])}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-orange-600 hover:bg-orange-50 transition-colors border border-transparent hover:border-orange-200 ml-3 flex-shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Restaurar
            </button>
          </motion.div>
        ))}
      </div>

      <div className="px-4 py-3 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">Se mantienen las últimas 20 versiones</p>
      </div>
    </div>
  );
}
