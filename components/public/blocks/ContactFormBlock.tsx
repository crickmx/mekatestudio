'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import type { ContactFormData } from '@/lib/blocks/types';
import type { Site } from '@/lib/supabase/types';
import { AnimatedSection } from '@/components/motion/AnimatedSection';
import { defaultConfig } from '@/lib/motion/config';

interface Props {
  data: ContactFormData;
  site: Site;
}

export function ContactFormBlock({ data, site }: Props) {
  const primary = site.primary_color || '#2563eb';
  const [submitted, setSubmitted] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [focused, setFocused] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const inputStyle = (name: string): React.CSSProperties => ({
    background: focused === name ? '#fff' : 'rgba(249,250,251,0.8)',
    border: `1.5px solid ${focused === name ? primary : '#e5e7eb'}`,
    boxShadow: focused === name ? `0 0 0 3px ${primary}18` : 'none',
    transition: 'all 0.2s ease',
  });

  const inputClass = 'w-full px-4 py-3 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none';

  return (
    <section className="py-16 md:py-24 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {(data.title || data.subtitle) && (
          <div className="text-center mb-12">
            {data.title && (
              <AnimatedSection delay={0}>
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3 leading-tight" style={{ letterSpacing: '-0.01em' }}>
                  {data.title}
                </h2>
              </AnimatedSection>
            )}
            {data.subtitle && (
              <AnimatedSection delay={0.08}>
                <p className="text-gray-500 text-lg max-w-xl mx-auto">{data.subtitle}</p>
              </AnimatedSection>
            )}
          </div>
        )}

        <div className={`grid gap-8 md:gap-12 ${data.showContactInfo ? 'md:grid-cols-5' : 'max-w-xl mx-auto'}`}>
          <AnimatedSection
            delay={0.1}
            className={data.showContactInfo ? 'md:col-span-3' : ''}
          >
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4 }}
                  className="text-center py-12"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
                    className="w-14 h-14 rounded-full flex items-center justify-center text-2xl mx-auto mb-4"
                    style={{ backgroundColor: `${primary}15` }}
                  >
                    ✓
                  </motion.div>
                  <p className="text-gray-700 font-medium text-lg">
                    {data.successMessage ?? 'Gracias, pronto nos pondremos en contacto.'}
                  </p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {data.fields.map((field) => (
                    <div key={field.name}>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        {field.label}
                        {field.required && <span className="text-red-500 ml-1">*</span>}
                      </label>
                      {field.type === 'textarea' ? (
                        <textarea
                          name={field.name}
                          placeholder={field.placeholder}
                          required={field.required}
                          rows={4}
                          value={values[field.name] ?? ''}
                          onChange={e => setValues(p => ({ ...p, [field.name]: e.target.value }))}
                          onFocus={() => setFocused(field.name)}
                          onBlur={() => setFocused(null)}
                          className={`${inputClass} resize-none`}
                          style={inputStyle(field.name)}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          name={field.name}
                          required={field.required}
                          value={values[field.name] ?? ''}
                          onChange={e => setValues(p => ({ ...p, [field.name]: e.target.value }))}
                          onFocus={() => setFocused(field.name)}
                          onBlur={() => setFocused(null)}
                          className={inputClass}
                          style={inputStyle(field.name)}
                        >
                          <option value="">Selecciona una opción</option>
                          {(field.options ?? []).map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type}
                          name={field.name}
                          placeholder={field.placeholder}
                          required={field.required}
                          value={values[field.name] ?? ''}
                          onChange={e => setValues(p => ({ ...p, [field.name]: e.target.value }))}
                          onFocus={() => setFocused(field.name)}
                          onBlur={() => setFocused(null)}
                          className={inputClass}
                          style={inputStyle(field.name)}
                        />
                      )}
                    </div>
                  ))}
                  <motion.button
                    type="submit"
                    className="w-full text-white font-semibold py-3.5 rounded-xl text-sm"
                    style={{ backgroundColor: primary, boxShadow: `0 6px 24px ${primary}35` }}
                    whileHover={{ scale: 1.01, boxShadow: `0 10px 32px ${primary}45` }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                  >
                    {data.submitLabel ?? 'Enviar'}
                  </motion.button>
                  <p className="text-xs text-gray-400 text-center">
                    Tu información es confidencial y no será compartida.
                  </p>
                </form>
              )}
            </div>
          </AnimatedSection>

          {data.showContactInfo && (
            <AnimatedSection delay={0.2} className="md:col-span-2 space-y-6">
              {data.whatsapp && (
                <motion.a
                  href={`https://wa.me/${data.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex gap-4 p-5 bg-white rounded-2xl border border-gray-100 shadow-sm"
                  whileHover={{ y: -2, boxShadow: defaultConfig.cardHoverShadow }}
                  transition={{ duration: 0.25 }}
                >
                  <span className="text-2xl flex-shrink-0">📱</span>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">WhatsApp</p>
                    <p className="text-gray-500 text-sm mt-0.5">{data.whatsapp}</p>
                    <p className="text-sm mt-2 font-medium" style={{ color: primary }}>Abrir WhatsApp →</p>
                  </div>
                </motion.a>
              )}
              {data.email && (
                <motion.div
                  className="flex gap-4 p-5 bg-white rounded-2xl border border-gray-100 shadow-sm"
                  whileHover={{ y: -2, boxShadow: defaultConfig.cardHoverShadow }}
                  transition={{ duration: 0.25 }}
                >
                  <span className="text-2xl flex-shrink-0">✉️</span>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">Correo electrónico</p>
                    <p className="text-gray-500 text-sm mt-0.5">{data.email}</p>
                  </div>
                </motion.div>
              )}
              {data.phone && (
                <motion.div
                  className="flex gap-4 p-5 bg-white rounded-2xl border border-gray-100 shadow-sm"
                  whileHover={{ y: -2, boxShadow: defaultConfig.cardHoverShadow }}
                  transition={{ duration: 0.25 }}
                >
                  <span className="text-2xl flex-shrink-0">📞</span>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">Teléfono</p>
                    <p className="text-gray-500 text-sm mt-0.5">{data.phone}</p>
                  </div>
                </motion.div>
              )}
              {data.hours && (
                <motion.div
                  className="flex gap-4 p-5 bg-white rounded-2xl border border-gray-100 shadow-sm"
                  whileHover={{ y: -2, boxShadow: defaultConfig.cardHoverShadow }}
                  transition={{ duration: 0.25 }}
                >
                  <span className="text-2xl flex-shrink-0">🕐</span>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">Horario</p>
                    <p className="text-gray-500 text-sm mt-0.5 whitespace-pre-line">{data.hours}</p>
                  </div>
                </motion.div>
              )}
            </AnimatedSection>
          )}
        </div>
      </div>
    </section>
  );
}
