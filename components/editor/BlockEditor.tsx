'use client';

import { useState } from 'react';
import { Plus, Trash2, Copy, ChevronUp, ChevronDown, ChevronRight, Code2, FormInput } from 'lucide-react';
import type { Block, BlockType, VisualCloneSectionData } from '@/lib/blocks/types';
import { BLOCK_TYPE_LABELS, BLOCK_DEFAULTS } from '@/lib/blocks/types';

interface BlockEditorProps {
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
}

const BLOCK_TYPES = Object.entries(BLOCK_TYPE_LABELS) as [BlockType, string][];

// ── Visual clone section editor ───────────────────────────────────────────────

function VisualCloneSectionEditor({
  data,
  onChange,
}: {
  data: VisualCloneSectionData;
  onChange: (updated: VisualCloneSectionData) => void;
}) {
  const [tab, setTab] = useState<'fields' | 'html' | 'css'>('fields');
  const fields = data.editableFields ?? {};

  const setField = (key: keyof typeof fields, value: string) => {
    onChange({ ...data, editableFields: { ...fields, [key]: value } });
  };

  return (
    <div className="space-y-3">
      {/* Label */}
      <div>
        <label className="text-xs font-medium text-gray-500 block mb-1">Etiqueta del bloque</label>
        <input
          value={data.label}
          onChange={e => onChange({ ...data, label: e.target.value })}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Tab switcher */}
      <div className="flex border border-gray-200 rounded-lg overflow-hidden text-xs font-medium">
        {([['fields', 'Campos', FormInput], ['html', 'HTML', Code2], ['css', 'CSS', Code2]] as const).map(([t, label, Icon]) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex items-center gap-1 flex-1 px-3 py-2 transition-colors ${
              tab === t ? 'bg-blue-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Icon className="w-3 h-3" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'fields' && (
        <div className="space-y-3">
          {[
            ['title', 'Título', 'text'],
            ['subtitle', 'Subtítulo', 'text'],
            ['bodyText', 'Texto principal', 'textarea'],
            ['buttonText', 'Texto del botón', 'text'],
            ['buttonUrl', 'URL del botón', 'text'],
            ['imageUrl', 'URL de imagen', 'text'],
            ['imageAlt', 'Alt de imagen', 'text'],
          ].map(([key, label, type]) => (
            <div key={key}>
              <label className="text-xs font-medium text-gray-500 block mb-1">{label}</label>
              {type === 'textarea' ? (
                <textarea
                  value={(fields as Record<string, string>)[key] ?? ''}
                  onChange={e => setField(key as keyof typeof fields, e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                />
              ) : (
                <input
                  type="text"
                  value={(fields as Record<string, string>)[key] ?? ''}
                  onChange={e => setField(key as keyof typeof fields, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              )}
            </div>
          ))}
          {data.assets && data.assets.length > 0 && (
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Imágenes detectadas</label>
              <div className="flex flex-wrap gap-2">
                {data.assets.slice(0, 6).map((asset, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={asset.url}
                    alt={asset.alt ?? ''}
                    className="w-16 h-16 object-cover rounded-md border border-gray-200"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'html' && (
        <div>
          <p className="text-xs text-gray-500 mb-2">HTML sanitizado del bloque. Edita con cuidado.</p>
          <textarea
            value={data.html}
            onChange={e => onChange({ ...data, html: e.target.value })}
            rows={16}
            spellCheck={false}
            className="w-full px-3 py-3 border border-gray-200 rounded-lg text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 resize-y"
          />
        </div>
      )}

      {tab === 'css' && (
        <div>
          <p className="text-xs text-gray-500 mb-2">CSS aislado del bloque (prefijado con .cloned-block-{data.blockId}).</p>
          <textarea
            value={data.css}
            onChange={e => onChange({ ...data, css: e.target.value })}
            rows={16}
            spellCheck={false}
            className="w-full px-3 py-3 border border-gray-200 rounded-lg text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 resize-y"
          />
        </div>
      )}
    </div>
  );
}

export function BlockEditor({ blocks, onChange }: BlockEditorProps) {
  const [addingBlock, setAddingBlock] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [jsonErrors, setJsonErrors] = useState<Record<number, string>>({});
  const [jsonValues, setJsonValues] = useState<Record<number, string>>({});

  const getJsonValue = (index: number) => {
    if (jsonValues[index] !== undefined) return jsonValues[index];
    return JSON.stringify(blocks[index].data, null, 2);
  };

  const addBlock = (type: BlockType) => {
    const newBlock = { type, data: BLOCK_DEFAULTS[type] } as Block;
    const next = [...blocks, newBlock];
    onChange(next);
    setExpandedIndex(next.length - 1);
    setAddingBlock(false);
  };

  const removeBlock = (index: number) => {
    const next = blocks.filter((_, i) => i !== index);
    onChange(next);
    setExpandedIndex(null);
    setJsonValues(prev => {
      const updated: Record<number, string> = {};
      Object.entries(prev).forEach(([k, v]) => {
        const n = parseInt(k);
        if (n < index) updated[n] = v;
        else if (n > index) updated[n - 1] = v;
      });
      return updated;
    });
    setJsonErrors(prev => {
      const updated: Record<number, string> = {};
      Object.entries(prev).forEach(([k, v]) => {
        const n = parseInt(k);
        if (n < index) updated[n] = v;
        else if (n > index) updated[n - 1] = v;
      });
      return updated;
    });
  };

  const duplicateBlock = (index: number) => {
    const copy = JSON.parse(JSON.stringify(blocks[index]));
    const next = [...blocks.slice(0, index + 1), copy, ...blocks.slice(index + 1)];
    onChange(next);
  };

  const moveBlock = (index: number, dir: -1 | 1) => {
    const next = [...blocks];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
    setExpandedIndex(target);
  };

  const handleJsonChange = (index: number, value: string) => {
    setJsonValues(prev => ({ ...prev, [index]: value }));
    try {
      const parsed = JSON.parse(value);
      const next = blocks.map((b, i) => i === index ? { ...b, data: parsed } : b);
      onChange(next);
      setJsonErrors(prev => { const u = { ...prev }; delete u[index]; return u; });
    } catch {
      setJsonErrors(prev => ({ ...prev, [index]: 'JSON inválido' }));
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
          Bloques de contenido
        </label>
        {blocks.length > 0 && (
          <span className="text-xs text-gray-400">{blocks.length} bloque{blocks.length !== 1 ? 's' : ''}</span>
        )}
      </div>

      {/* Block list */}
      {blocks.length > 0 && (
        <div className="space-y-2 mb-3">
          {blocks.map((block, i) => (
            <div
              key={i}
              className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm"
            >
              {/* Block header */}
              <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors">
                <button
                  type="button"
                  onClick={() => setExpandedIndex(expandedIndex === i ? null : i)}
                  className="flex items-center gap-2 flex-1 min-w-0 text-left"
                >
                  <ChevronRight
                    className="w-4 h-4 text-gray-400 flex-shrink-0 transition-transform"
                    style={{ transform: expandedIndex === i ? 'rotate(90deg)' : 'rotate(0deg)' }}
                  />
                  <div className="min-w-0 flex-1">
                    <span className="text-sm font-semibold text-gray-800 block truncate">
                      {BLOCK_TYPE_LABELS[block.type]}
                    </span>
                    <span className="text-xs text-gray-400">{block.type}</span>
                  </div>
                </button>

                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => moveBlock(i, -1)}
                    disabled={i === 0}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-white disabled:opacity-30 transition-colors"
                    title="Subir"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBlock(i, 1)}
                    disabled={i === blocks.length - 1}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-white disabled:opacity-30 transition-colors"
                    title="Bajar"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateBlock(i)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-white transition-colors"
                    title="Duplicar"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBlock(i)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-white transition-colors"
                    title="Eliminar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Expanded editor */}
              {expandedIndex === i && (
                <div className="border-t border-gray-100 p-4">
                  {block.type === 'visual_clone_section' ? (
                    <VisualCloneSectionEditor
                      data={block.data}
                      onChange={updated => {
                        const next = blocks.map((b, idx) =>
                          idx === i ? { ...b, data: updated } : b
                        ) as Block[];
                        onChange(next);
                      }}
                    />
                  ) : (
                    <>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-gray-500">
                          Edita los datos del bloque en formato JSON
                        </p>
                        {jsonErrors[i] && (
                          <span className="text-xs text-red-500 font-medium">{jsonErrors[i]}</span>
                        )}
                      </div>
                      <textarea
                        value={getJsonValue(i)}
                        onChange={e => handleJsonChange(i, e.target.value)}
                        rows={14}
                        spellCheck={false}
                        className={`w-full px-3 py-3 border rounded-lg text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 resize-y transition-colors ${
                          jsonErrors[i]
                            ? 'border-red-300 focus:ring-red-500 bg-red-50'
                            : 'border-gray-200 focus:ring-blue-500 bg-gray-50'
                        }`}
                      />
                      {jsonErrors[i] && (
                        <p className="text-xs text-red-500 mt-1">
                          Corrige el JSON antes de guardar para que los cambios de este bloque surtan efecto.
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add block */}
      {addingBlock ? (
        <div className="border border-blue-200 rounded-xl bg-blue-50 p-4">
          <p className="text-sm font-medium text-gray-700 mb-3">Selecciona un tipo de bloque:</p>
          <div className="grid grid-cols-2 gap-2">
            {BLOCK_TYPES.map(([type, label]) => (
              <button
                key={type}
                type="button"
                onClick={() => addBlock(type)}
                className="text-left px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-700 hover:border-blue-400 hover:bg-blue-50 transition-colors"
              >
                <span className="font-medium text-gray-900 block text-xs">{label}</span>
                <span className="text-gray-400 text-xs">{type}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setAddingBlock(false)}
            className="mt-3 text-sm text-gray-500 hover:text-gray-700"
          >
            Cancelar
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAddingBlock(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-200 rounded-xl text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-all"
        >
          <Plus className="w-4 h-4" />
          Agregar bloque
        </button>
      )}

      {blocks.length === 0 && !addingBlock && (
        <p className="text-xs text-gray-400 text-center mt-2">
          Sin bloques. El contenido HTML de arriba se usará como fallback.
        </p>
      )}
    </div>
  );
}
