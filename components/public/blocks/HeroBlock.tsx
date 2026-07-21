'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import type { HeroData } from '@/lib/blocks/types';
import type { Site } from '@/lib/supabase/types';
import { defaultConfig } from '@/lib/motion/config';
import { isLightColor, darkenColor } from '@/lib/utils';

interface Props {
  data: HeroData;
  site: Site;
}

export function HeroBlock({ data, site }: Props) {
  const align = data.align ?? 'center';
  const primary = site.primary_color || '#1e40af';
  const secondary = site.secondary_color || '#0ea5e9';
  const hasBg = !!data.backgroundImage;
  const hasForm = !!(data.heroForm?.fields?.length);
  const use5050 = align === 'left' && hasForm;

  // On a light primary (no bg image), use dark text
  const primaryIsLight = !hasBg && isLightColor(primary);
  const effectivePrimary = primaryIsLight ? darkenColor(primary, 0.3) : primary;

  const textColor = hasBg ? 'text-white' : 'text-gray-900';
  const subColor = hasBg ? 'text-white/80' : 'text-gray-600';
  const eyebrowBg = hasBg ? 'bg-white/15 text-white border border-white/30' : '';
  const eyebrowStyle = hasBg ? {} : { backgroundColor: `${effectivePrimary}15`, color: effectivePrimary };

  return (
    <section className="relative overflow-hidden flex items-center" style={{ minHeight: hasBg ? '600px' : 'auto' }}>
      {/* Background */}
      {hasBg ? (
        <>
          <div className="absolute inset-0 z-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data.backgroundImage} alt="" className="w-full h-full object-cover object-center" />
          </div>
          <div className="absolute inset-0 z-0" style={{ background: `linear-gradient(135deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.45) 60%, rgba(0,0,0,0.30) 100%)` }} />
        </>
      ) : (
        <div className="absolute inset-0 z-0" style={{ background: `linear-gradient(135deg, ${effectivePrimary}0f 0%, ${secondary}08 50%, ${effectivePrimary}05 100%)`, borderBottom: `1px solid ${effectivePrimary}18` }} />
      )}

      <div className={`relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 ${hasBg ? 'py-16 md:py-28' : 'py-12 md:py-20'}`}>
        {use5050 ? (
          /* 50/50 Layout: copy left, form right */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Left: copy */}
            <div className="flex flex-col justify-center">
              {data.eyebrow && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: defaultConfig.ease }}
                  className={`inline-flex items-center gap-2 text-xs font-bold px-4 py-1.5 rounded-full mb-5 tracking-widest uppercase w-fit ${eyebrowBg}`}
                  style={eyebrowStyle}
                >
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: hasBg ? '#fff' : primary }} />
                  {data.eyebrow}
                </motion.div>
              )}

              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: defaultConfig.ease, delay: 0.1 }}
                className={`font-extrabold leading-tight mb-5 ${textColor}`}
                style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)', letterSpacing: '-0.02em' }}
              >
                {data.title}
              </motion.h1>

              {data.subtitle && (
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, ease: defaultConfig.ease, delay: 0.2 }}
                  className={`text-lg leading-relaxed mb-6 ${subColor}`}
                >
                  {data.subtitle}
                </motion.p>
              )}

              {data.bullets && data.bullets.length > 0 && (
                <motion.ul
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: defaultConfig.ease, delay: 0.28 }}
                  className="space-y-2.5 mb-8"
                >
                  {data.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="mt-1 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: effectivePrimary }}>
                        <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      </span>
                      <span className={`text-sm font-medium ${hasBg ? 'text-white/90' : 'text-gray-700'}`}>{b}</span>
                    </li>
                  ))}
                </motion.ul>
              )}

              {(data.primaryButtonText || data.secondaryButtonText) && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: defaultConfig.ease, delay: 0.38 }}
                  className="flex flex-wrap gap-3"
                >
                  {data.primaryButtonText && data.primaryButtonUrl && (
                    <motion.a
                      href={data.primaryButtonUrl}
                      className="inline-flex items-center gap-2 text-white font-bold px-5 sm:px-7 py-3 sm:py-3.5 rounded-xl text-sm"
                      style={{ backgroundColor: effectivePrimary, boxShadow: `0 8px 24px ${effectivePrimary}55` }}
                      whileHover={{ scale: 1.03, y: -2 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      {data.primaryButtonText}
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                    </motion.a>
                  )}
                  {data.secondaryButtonText && data.secondaryButtonUrl && (
                    <motion.a
                      href={data.secondaryButtonUrl}
                      className={`inline-flex items-center gap-2 font-semibold px-5 sm:px-7 py-3 sm:py-3.5 rounded-xl border-2 text-sm ${hasBg ? 'text-white border-white/40 hover:border-white' : ''}`}
                      style={hasBg ? {} : { borderColor: `${effectivePrimary}60`, color: effectivePrimary }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      {data.secondaryButtonText}
                    </motion.a>
                  )}
                </motion.div>
              )}
            </div>

            {/* Right: floating form card */}
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, ease: defaultConfig.ease, delay: 0.15 }}
              className="lg:ml-auto w-full max-w-md"
            >
            <HeroFormCard data={data} primary={effectivePrimary} />
            </motion.div>
          </div>
        ) : (
          /* Centered or plain left layout */
          <div className={`max-w-3xl ${align === 'center' ? 'mx-auto text-center' : 'text-left'}`}>
            {data.eyebrow && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: defaultConfig.ease }}
                className={`inline-flex items-center gap-2 text-xs font-bold px-4 py-1.5 rounded-full mb-6 tracking-widest uppercase ${eyebrowBg}`}
                style={eyebrowStyle}
              >
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: hasBg ? '#fff' : primary }} />
                {data.eyebrow}
              </motion.div>
            )}

            <motion.h1
              initial={{ opacity: 0, y: defaultConfig.distance }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: defaultConfig.ease, delay: 0.15 }}
              className={`font-extrabold leading-tight mb-6 ${textColor}`}
              style={{ fontSize: 'clamp(2.2rem, 5vw, 4rem)', letterSpacing: '-0.02em' }}
            >
              {data.title}
            </motion.h1>

            {data.subtitle && (
              <motion.p
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: defaultConfig.ease, delay: 0.3 }}
                className={`text-base sm:text-lg md:text-xl leading-relaxed mb-10 ${subColor} ${align === 'center' ? 'mx-auto' : ''}`}
                style={{ maxWidth: '640px' }}
              >
                {data.subtitle}
              </motion.p>
            )}

            {(data.primaryButtonText || data.secondaryButtonText) && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: defaultConfig.ease, delay: 0.45 }}
                className={`flex flex-wrap gap-4 ${align === 'center' ? 'justify-center' : 'justify-start'}`}
              >
                {data.primaryButtonText && data.primaryButtonUrl && (
                  <motion.a
                    href={data.primaryButtonUrl}
                    className="inline-flex items-center gap-2 text-white font-semibold px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl text-sm sm:text-base"
                    style={{ backgroundColor: effectivePrimary, boxShadow: `0 8px 30px ${effectivePrimary}40` }}
                    whileHover={{ scale: 1.03, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {data.primaryButtonText}
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                  </motion.a>
                )}
                {data.secondaryButtonText && data.secondaryButtonUrl && (
                  <motion.a
                    href={data.secondaryButtonUrl}
                    className={`inline-flex items-center gap-2 font-semibold px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl border-2 text-sm sm:text-base ${hasBg ? 'text-white border-white/40 bg-white/10 backdrop-blur-sm' : 'bg-white/60 backdrop-blur-sm'}`}
                    style={hasBg ? {} : { borderColor: `${effectivePrimary}50`, color: effectivePrimary }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {data.secondaryButtonText}
                  </motion.a>
                )}
              </motion.div>
            )}
          </div>
        )}
      </div>

      {!hasBg && (
        <div className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none" style={{ background: 'linear-gradient(to bottom, transparent, rgba(255,255,255,0.3))' }} />
      )}
    </section>
  );
}

function HeroFormCard({ data, primary }: { data: HeroData; primary: string }) {
  const [submitted, setSubmitted] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const form = data.heroForm!;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="bg-white rounded-2xl shadow-2xl p-8 text-center border border-gray-100">
        <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: `${primary}15` }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={primary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">¡Solicitud recibida!</h3>
        <p className="text-sm text-gray-500">Un asesor se pondrá en contacto contigo en breve.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
      <div className="px-7 py-5 border-b border-gray-50" style={{ background: `linear-gradient(135deg, ${primary}08, ${primary}04)` }}>
        <h3 className="text-lg font-bold text-gray-900">{form.submitLabel ? `Solicitar ${form.submitLabel}` : 'Cotizar Ahora'}</h3>
        <p className="text-xs text-gray-500 mt-0.5">Sin compromiso · Respuesta en minutos</p>
      </div>
      <form onSubmit={handleSubmit} className="p-7 space-y-4">
        {form.fields.map(field => (
          <div key={field.name}>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{field.label}</label>
            {field.type === 'textarea' ? (
              <textarea
                name={field.name}
                placeholder={field.placeholder ?? field.label}
                required={field.required}
                rows={3}
                value={values[field.name] ?? ''}
                onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 resize-none text-gray-800"
                style={{ '--tw-ring-color': primary } as React.CSSProperties}
              />
            ) : (
              <input
                type={field.type}
                name={field.name}
                placeholder={field.placeholder ?? field.label}
                required={field.required}
                value={values[field.name] ?? ''}
                onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 text-gray-800"
                style={{ '--tw-ring-color': primary } as React.CSSProperties}
              />
            )}
          </div>
        ))}
        <button
          type="submit"
          className="w-full py-3.5 rounded-xl text-white font-bold text-sm transition-all"
          style={{ backgroundColor: primary, boxShadow: `0 6px 20px ${primary}40` }}
          onMouseEnter={e => (e.currentTarget.style.opacity = '0.9')}
          onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
        >
          {form.submitLabel ?? 'Cotizar Ahora'} →
        </button>
        <p className="text-[11px] text-gray-400 text-center">Al enviar aceptas nuestro aviso de privacidad</p>
      </form>
    </div>
  );
}
