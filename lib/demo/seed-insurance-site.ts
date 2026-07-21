'use client';

import { createClient } from '@/lib/supabase/client';
import type { Site } from '@/lib/supabase/types';
import type { Block } from '@/lib/blocks/types';

const DEMO_SLUG = 'demo-agente-seguros';

// ── Page blocks ──────────────────────────────────────────────────────────────

const homeBlocks: Block[] = [
  {
    type: 'hero',
    data: {
      eyebrow: 'Asesoría profesional en seguros',
      title: 'Seguros claros, asesoría cercana y protección real',
      subtitle: 'Te ayudo a encontrar el seguro ideal para proteger tu auto, tu salud, tu familia y tu patrimonio.',
      primaryButtonText: 'Solicitar asesoría',
      primaryButtonUrl: '/site/demo-agente-seguros/contacto',
      secondaryButtonText: 'Ver servicios',
      secondaryButtonUrl: '/site/demo-agente-seguros/servicios',
      align: 'center',
    },
  },
  {
    type: 'feature_grid',
    data: {
      eyebrow: 'Lo que ofrezco',
      title: '¿Qué seguros puedo ayudarte a contratar?',
      columns: 3,
      background: 'white',
      items: [
        { icon: '🚗', title: 'Auto', description: 'Protege tu vehículo ante accidentes, robo y daños a terceros. Cotizamos con las mejores aseguradoras del mercado.' },
        { icon: '❤️', title: 'Vida', description: 'Garantiza el bienestar de tu familia con un seguro de vida que se adapta a tu etapa de vida y necesidades.' },
        { icon: '🏥', title: 'Gastos Médicos Mayores', description: 'Accede a la mejor atención médica sin preocuparte por el costo. Planes para individuos, familias y ejecutivos.' },
        { icon: '🏠', title: 'Hogar', description: 'Protege tu casa y contenido ante incendios, robos, daños por agua y catástrofes naturales.' },
        { icon: '🏢', title: 'Empresas', description: 'Soluciones de seguro para proteger tu negocio, empleados, activos y responsabilidad civil.' },
        { icon: '✈️', title: 'Viajes', description: 'Viaja con tranquilidad. Cobertura médica, equipaje, cancelaciones y asistencia en el extranjero.' },
      ],
    },
  },
  {
    type: 'image_text',
    data: {
      imageUrl: 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=800',
      imageAlt: 'Asesor de seguros con cliente',
      eyebrow: 'Por qué elegirme',
      title: '¿Por qué contratar con un agente independiente?',
      body: '<p>Como agente independiente, trabajo <strong>para ti, no para una aseguradora</strong>. Comparo opciones del mercado y te recomiendo la cobertura más conveniente según tu situación real.</p><ul style="margin-top:1rem;padding-left:1.25rem;list-style:disc;color:#4b5563;line-height:1.8"><li>Asesoría personalizada sin costo adicional</li><li>Comparación de múltiples aseguradoras</li><li>Apoyo completo en siniestros</li><li>Seguimiento durante toda la vigencia</li></ul>',
      buttonText: 'Conocer más',
      buttonUrl: '/site/demo-agente-seguros/nosotros',
      imagePosition: 'right',
    },
  },
  {
    type: 'testimonials',
    data: {
      eyebrow: 'Clientes satisfechos',
      title: 'Lo que dicen quienes ya me eligieron',
      background: 'gray',
      items: [
        { quote: 'Contraté mi seguro de auto con él y la atención fue excelente. Cuando tuve un accidente, me acompañó en todo el proceso de reclamación sin complicaciones.', author: 'Carlos Mendoza', role: 'Cliente desde 2021' },
        { quote: 'Me explicó con claridad las diferencias entre los planes de gastos médicos. Al final elegí uno que se ajustaba perfectamente a mi presupuesto familiar.', author: 'Laura García', role: 'Cliente desde 2020' },
        { quote: 'Tenía dudas sobre qué tipo de seguro de vida necesitaba. Me orientó muy bien y terminé con una póliza que realmente me da tranquilidad.', author: 'Roberto Sánchez', role: 'Cliente desde 2022' },
      ],
    },
  },
  {
    type: 'cta',
    data: {
      title: '¿Listo para protegerte?',
      subtitle: 'Una llamada de 15 minutos puede ahorrarte miles de pesos y darte mucha tranquilidad.',
      primaryButtonText: 'Solicita una asesoría sin costo',
      primaryButtonUrl: '/site/demo-agente-seguros/contacto',
      background: 'brand',
    },
  },
];

const serviciosBlocks: Block[] = [
  {
    type: 'hero',
    data: {
      eyebrow: 'Soluciones de protección',
      title: 'Servicios de seguros para personas, familias y empresas',
      subtitle: 'Encuentra el seguro ideal para cada etapa de tu vida y protege lo que más valoras.',
      align: 'center',
    },
  },
  {
    type: 'image_text',
    data: {
      imageUrl: 'https://images.pexels.com/photos/1719648/pexels-photo-1719648.jpeg?auto=compress&cs=tinysrgb&w=800',
      imageAlt: 'Seguro de auto',
      eyebrow: 'Movilidad protegida',
      title: 'Seguro de Auto',
      body: '<p>Tu vehículo es una inversión importante. Con el seguro de auto adecuado estarás protegido ante cualquier imprevisto.</p><ul style="margin-top:1rem;padding-left:1.25rem;list-style:disc;color:#4b5563;line-height:1.8"><li>Cobertura de daños propios y a terceros</li><li>Robo total y parcial</li><li>Gastos médicos a ocupantes</li><li>Asistencia vial 24/7</li><li>Auto sustituto</li></ul>',
      buttonText: 'Solicitar cotización',
      buttonUrl: '/site/demo-agente-seguros/contacto',
      imagePosition: 'right',
    },
  },
  {
    type: 'image_text',
    data: {
      imageUrl: 'https://images.pexels.com/photos/3807517/pexels-photo-3807517.jpeg?auto=compress&cs=tinysrgb&w=800',
      imageAlt: 'Familia protegida',
      eyebrow: 'Protección familiar',
      title: 'Seguro de Vida',
      body: '<p>Protege a las personas que más quieres. Un seguro de vida les garantiza estabilidad financiera ante lo imprevisto.</p><ul style="margin-top:1rem;padding-left:1.25rem;list-style:disc;color:#4b5563;line-height:1.8"><li>Suma asegurada en caso de fallecimiento</li><li>Cobertura por invalidez total y permanente</li><li>Enfermedades graves (cáncer, infarto, etc.)</li><li>Planes temporales y vitalicios</li></ul>',
      buttonText: 'Solicitar cotización',
      buttonUrl: '/site/demo-agente-seguros/contacto',
      imagePosition: 'left',
    },
  },
  {
    type: 'image_text',
    data: {
      imageUrl: 'https://images.pexels.com/photos/40568/medical-appointment-doctor-healthcare-40568.jpeg?auto=compress&cs=tinysrgb&w=800',
      imageAlt: 'Atención médica',
      eyebrow: 'Salud sin límites',
      title: 'Gastos Médicos Mayores',
      body: '<p>Accede a hospitales, médicos y tratamientos de primer nivel sin comprometer tu patrimonio.</p><ul style="margin-top:1rem;padding-left:1.25rem;list-style:disc;color:#4b5563;line-height:1.8"><li>Hospitalización y cirugías</li><li>Honorarios médicos y especialistas</li><li>Maternidad y recién nacidos</li><li>Red de hospitales de primer nivel</li></ul>',
      buttonText: 'Solicitar cotización',
      buttonUrl: '/site/demo-agente-seguros/contacto',
      imagePosition: 'right',
    },
  },
  {
    type: 'feature_grid',
    data: {
      eyebrow: 'Más coberturas',
      title: 'También te ayudo con',
      columns: 3,
      background: 'gray',
      items: [
        { icon: '🏠', title: 'Hogar', description: 'Incendio, robo, daños por agua, fenómenos naturales y responsabilidad civil familiar.' },
        { icon: '🏢', title: 'Empresarial', description: 'Responsabilidad civil, activos, empleados clave, gastos médicos colectivos y continuidad del negocio.' },
        { icon: '✈️', title: 'Viajes', description: 'Cobertura médica internacional, equipaje, cancelación de vuelos y asistencia 24/7 en el extranjero.' },
      ],
    },
  },
  {
    type: 'cta',
    data: {
      title: 'Encuentra tu cobertura ideal',
      subtitle: 'Cuéntame tu situación y te recomiendo el seguro que mejor se adapta a ti.',
      primaryButtonText: 'Solicitar cotización',
      primaryButtonUrl: '/site/demo-agente-seguros/contacto',
      background: 'brand',
    },
  },
];

const nosotrosBlocks: Block[] = [
  {
    type: 'hero',
    data: {
      eyebrow: 'Mi asesoría de seguros',
      title: 'Más de 10 años ayudando a personas y empresas a proteger lo que más importa',
      subtitle: 'Soy un agente independiente que trabaja para ti, no para una aseguradora.',
      align: 'center',
    },
  },
  {
    type: 'text_section',
    data: {
      eyebrow: 'Mi historia',
      title: '¿Quién soy?',
      body: '<p>Soy un agente de seguros enfocado en ayudarte a tomar decisiones claras, informadas y convenientes. No trabajo para una sola aseguradora, sino que <strong>comparo el mercado para ofrecerte siempre la mejor opción</strong> para tu situación específica.</p><p style="margin-top:1rem">Entiendo que hablar de seguros puede parecer complicado o incluso aburrido. Mi labor es hacer ese proceso simple, transparente y, sobre todo, útil para ti. Sin letra chica, sin tecnicismos innecesarios.</p>',
      align: 'left',
    },
  },
  {
    type: 'feature_grid',
    data: {
      eyebrow: 'Mi metodología',
      title: '¿Cómo trabajo contigo?',
      columns: 2,
      background: 'gray',
      items: [
        { icon: '👤', title: 'Atención personalizada', description: 'Cada cliente es diferente. Analizo tu perfil, necesidades y presupuesto para recomendarte la cobertura correcta.' },
        { icon: '📊', title: 'Comparación de opciones', description: 'Trabajo con las principales aseguradoras del mercado. Comparo coberturas y precios para que tomes la mejor decisión.' },
        { icon: '🛡️', title: 'Acompañamiento en siniestros', description: 'Cuando ocurre lo inesperado, estoy contigo. Te guío en el proceso de reclamación paso a paso.' },
        { icon: '🔄', title: 'Seguimiento en la vigencia', description: 'Mi relación contigo no termina al firmar la póliza. Hago revisiones periódicas para que tu cobertura siempre sea la correcta.' },
      ],
    },
  },
  {
    type: 'faq',
    data: {
      eyebrow: 'Dudas frecuentes',
      title: 'Preguntas que me hacen seguido',
      items: [
        { question: '¿Cuánto cuesta tu asesoría?', answer: 'Mi asesoría es completamente gratuita para ti. La comisión la paga la aseguradora, no el cliente. Así que puedes solicitar información sin ningún compromiso ni costo.' },
        { question: '¿Trabajas con todas las aseguradoras?', answer: 'Trabajo con las principales aseguradoras del mercado mexicano: GNP, AXA, Metlife, Banorte Generali, HDI, Qualitas y más. Siempre te ofrezco opciones para que compares y decidas.' },
        { question: '¿Puedo contratar si ya tengo un seguro?', answer: 'Por supuesto. Puedo revisar tu póliza actual y comparar si hay mejores opciones disponibles. Muchas veces los clientes descubren que pueden tener más cobertura por el mismo precio.' },
        { question: '¿Qué pasa si tengo un siniestro?', answer: 'Te acompaño en todo el proceso de reclamación. Te explico qué documentación necesitas, te ayudo a presentar el reporte y hago seguimiento hasta que recibas la indemnización que te corresponde.' },
      ],
    },
  },
  {
    type: 'cta',
    data: {
      title: 'Hablemos de tu protección',
      subtitle: 'Una conversación de 15 minutos puede darte claridad y tranquilidad para los próximos años.',
      primaryButtonText: 'Agenda tu asesoría gratuita',
      primaryButtonUrl: '/site/demo-agente-seguros/contacto',
      background: 'brand',
    },
  },
];

const contactoBlocks: Block[] = [
  {
    type: 'hero',
    data: {
      eyebrow: 'Estoy aquí para ayudarte',
      title: 'Solicita tu asesoría sin costo',
      subtitle: 'Completa el formulario y me pongo en contacto contigo en menos de 24 horas.',
      align: 'center',
    },
  },
  {
    type: 'contact_form',
    data: {
      title: 'Cuéntame qué necesitas',
      subtitle: 'Respondo todos los mensajes en horario de atención.',
      showContactInfo: true,
      email: 'agente@demo-seguros.mx',
      phone: '+52 55 0000 0000',
      whatsapp: '5215500000000',
      hours: 'Lun – Vie: 9:00 – 18:00 hrs\nSáb: 9:00 – 13:00 hrs',
      fields: [
        { name: 'nombre', label: 'Nombre completo', type: 'text', placeholder: 'Tu nombre', required: true },
        { name: 'telefono', label: 'Teléfono', type: 'tel', placeholder: '+52 55 0000 0000', required: false },
        { name: 'email', label: 'Correo electrónico', type: 'email', placeholder: 'correo@ejemplo.com', required: true },
        {
          name: 'seguro',
          label: 'Tipo de seguro de interés',
          type: 'select',
          options: ['Seguro de Auto', 'Seguro de Vida', 'Gastos Médicos Mayores', 'Seguro de Hogar', 'Seguro Empresarial', 'Otro / No sé cuál necesito'],
          required: false,
        },
        { name: 'mensaje', label: 'Mensaje (opcional)', type: 'textarea', placeholder: 'Cuéntame brevemente tu situación o lo que necesitas...', required: false },
      ],
      submitLabel: 'Enviar solicitud',
      successMessage: 'Gracias por tu mensaje. Te responderé en menos de 24 horas.',
    },
  },
];

// ── Seed function ─────────────────────────────────────────────────────────────

interface DemoPage {
  title: string;
  slug: string;
  meta_title: string;
  meta_description: string;
  blocks: Block[];
  sort_order: number;
}

const DEMO_PAGES: DemoPage[] = [
  {
    title: 'Inicio',
    slug: 'home',
    meta_title: 'Agente de Seguros Profesional | Protección para ti y tu familia',
    meta_description: 'Encuentra seguros de auto, vida, gastos médicos y empresas con asesoría personalizada de un agente profesional.',
    blocks: homeBlocks,
    sort_order: 1,
  },
  {
    title: 'Servicios',
    slug: 'servicios',
    meta_title: 'Servicios de seguros | Auto, Vida, GMM y Empresas',
    meta_description: 'Conoce las principales soluciones de seguros para personas, familias y empresas.',
    blocks: serviciosBlocks,
    sort_order: 2,
  },
  {
    title: 'Nosotros',
    slug: 'nosotros',
    meta_title: 'Sobre mi asesoría de seguros',
    meta_description: 'Conoce cómo trabajo como agente de seguros y por qué puedo ayudarte a tomar mejores decisiones de protección.',
    blocks: nosotrosBlocks,
    sort_order: 3,
  },
  {
    title: 'Contacto',
    slug: 'contacto',
    meta_title: 'Contacto | Solicita tu asesoría de seguros',
    meta_description: 'Agenda una asesoría gratuita para conocer las mejores opciones de seguro según tus necesidades.',
    blocks: contactoBlocks,
    sort_order: 4,
  },
];

export async function seedDemoInsuranceSite(): Promise<{ site: Site; created: boolean }> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('No autenticado');

  // Check if demo already exists for this user
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: existing } = await (supabase as any)
    .from('sites')
    .select('*')
    .eq('user_id', user.id)
    .eq('slug', DEMO_SLUG)
    .maybeSingle();

  if (existing) {
    return { site: existing as Site, created: false };
  }

  // Create the site
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: site, error: siteError } = await (supabase as any)
    .from('sites')
    .insert({
      user_id: user.id,
      name: 'Demo Agente de Seguros',
      slug: DEMO_SLUG,
      description: 'Sitio web profesional para un agente de seguros independiente.',
      primary_color: '#0F4C81',
      secondary_color: '#00A6A6',
      status: 'published',
    })
    .select()
    .single();

  if (siteError) throw siteError;

  // Create all pages with blocks
  for (const page of DEMO_PAGES) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: pageError } = await (supabase as any)
      .from('pages')
      .insert({
        site_id: (site as Site).id,
        title: page.title,
        slug: page.slug,
        meta_title: page.meta_title,
        meta_description: page.meta_description,
        og_title: page.meta_title,
        og_description: page.meta_description,
        blocks: page.blocks,
        content: '',
        sort_order: page.sort_order,
        status: 'published',
      });
    if (pageError) throw pageError;
  }

  return { site: site as Site, created: true };
}
