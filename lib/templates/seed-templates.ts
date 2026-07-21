'use client';

import { createClient } from '@/lib/supabase/client';
import type { Block } from '@/lib/blocks/types';

// ── Template A: Agente de Seguros ─────────────────────────────────────────────

const segurosHomeBlocks: Block[] = [
  {
    type: 'hero',
    data: {
      eyebrow: 'Asesoría profesional en seguros',
      title: 'Seguros claros, asesoría cercana y protección real',
      subtitle: 'Te ayudo a encontrar el seguro ideal para proteger tu auto, tu salud, tu familia y tu patrimonio.',
      primaryButtonText: 'Solicitar asesoría',
      primaryButtonUrl: '/contacto',
      secondaryButtonText: 'Ver servicios',
      secondaryButtonUrl: '/servicios',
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
        { icon: '🚗', title: 'Auto', description: 'Protege tu vehículo ante accidentes, robo y daños a terceros.' },
        { icon: '❤️', title: 'Vida', description: 'Garantiza el bienestar de tu familia con la cobertura correcta.' },
        { icon: '🏥', title: 'Gastos Médicos', description: 'Accede a la mejor atención médica sin comprometer tu patrimonio.' },
        { icon: '🏠', title: 'Hogar', description: 'Protege tu casa ante incendios, robos y fenómenos naturales.' },
        { icon: '🏢', title: 'Empresas', description: 'Soluciones para proteger tu negocio, empleados y activos.' },
        { icon: '✈️', title: 'Viajes', description: 'Viaja con tranquilidad con cobertura médica internacional.' },
      ],
    },
  },
  {
    type: 'testimonials',
    data: {
      eyebrow: 'Clientes satisfechos',
      title: 'Lo que dicen quienes ya me eligieron',
      background: 'gray',
      items: [
        { quote: 'La atención fue excelente. Me explicó todo con claridad y encontré el seguro ideal para mi familia.', author: 'María González', role: 'Cliente desde 2022' },
        { quote: 'Cuando tuve un accidente, me acompañó en todo el proceso de reclamación sin complicaciones.', author: 'Carlos Mendoza', role: 'Cliente desde 2021' },
      ],
    },
  },
  {
    type: 'cta',
    data: {
      title: '¿Listo para protegerte?',
      subtitle: 'Una llamada de 15 minutos puede ahorrarte miles de pesos y darte mucha tranquilidad.',
      primaryButtonText: 'Solicita una asesoría sin costo',
      primaryButtonUrl: '/contacto',
      background: 'brand',
    },
  },
];

const segurosContactoBlocks: Block[] = [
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
      showContactInfo: true,
      email: 'agente@mi-sitio.mx',
      phone: '+52 55 0000 0000',
      hours: 'Lun – Vie: 9:00 – 18:00\nSáb: 9:00 – 13:00',
      fields: [
        { name: 'nombre', label: 'Nombre completo', type: 'text', placeholder: 'Tu nombre', required: true },
        { name: 'email', label: 'Correo electrónico', type: 'email', placeholder: 'correo@ejemplo.com', required: true },
        { name: 'telefono', label: 'Teléfono', type: 'tel', placeholder: '+52 55 0000 0000' },
        { name: 'seguro', label: 'Tipo de seguro', type: 'select', options: ['Auto', 'Vida', 'Gastos Médicos', 'Hogar', 'Empresas', 'Otro'] },
        { name: 'mensaje', label: 'Mensaje', type: 'textarea', placeholder: 'Cuéntame tu situación...' },
      ],
      submitLabel: 'Enviar solicitud',
      successMessage: 'Gracias, te contactaré en menos de 24 horas.',
    },
  },
];

const segurosFaqBlocks: Block[] = [
  {
    type: 'hero',
    data: {
      eyebrow: 'Todo lo que necesitas saber',
      title: 'Preguntas frecuentes sobre seguros',
      subtitle: 'Resuelve tus dudas antes de contratar.',
      align: 'center',
    },
  },
  {
    type: 'faq',
    data: {
      title: 'Preguntas frecuentes',
      items: [
        { question: '¿Cuánto cuesta tu asesoría?', answer: 'Mi asesoría es completamente gratuita. La comisión la paga la aseguradora.' },
        { question: '¿Con qué aseguradoras trabajas?', answer: 'Trabajo con las principales aseguradoras del mercado para ofrecerte siempre la mejor opción.' },
        { question: '¿Puedo cambiar mi seguro actual?', answer: 'Sí, puedo revisar tu póliza actual y comparar si hay mejores opciones disponibles.' },
        { question: '¿Qué pasa si tengo un siniestro?', answer: 'Te acompaño en todo el proceso de reclamación hasta que recibas tu indemnización.' },
      ],
    },
  },
  { type: 'cta', data: { title: '¿Tienes más preguntas?', primaryButtonText: 'Contáctame', primaryButtonUrl: '/contacto', background: 'brand' } },
];

// ── Template B: Despacho Profesional ──────────────────────────────────────────

const despachoHomeBlocks: Block[] = [
  {
    type: 'hero',
    data: {
      eyebrow: 'Despacho de servicios profesionales',
      title: 'Soluciones expertas para proteger tus intereses',
      subtitle: 'Brindamos asesoría especializada con décadas de experiencia y resultados probados.',
      primaryButtonText: 'Consulta inicial',
      primaryButtonUrl: '/contacto',
      secondaryButtonText: 'Nuestros servicios',
      secondaryButtonUrl: '/servicios',
      align: 'center',
    },
  },
  {
    type: 'feature_grid',
    data: {
      eyebrow: 'Áreas de práctica',
      title: 'Servicios especializados',
      columns: 3,
      background: 'white',
      items: [
        { icon: '⚖️', title: 'Área principal 1', description: 'Descripción del servicio y cómo beneficia a tus clientes.' },
        { icon: '📋', title: 'Área principal 2', description: 'Descripción del servicio y cómo beneficia a tus clientes.' },
        { icon: '🏛️', title: 'Área principal 3', description: 'Descripción del servicio y cómo beneficia a tus clientes.' },
      ],
    },
  },
  {
    type: 'image_text',
    data: {
      imageUrl: 'https://images.pexels.com/photos/3184360/pexels-photo-3184360.jpeg?auto=compress&cs=tinysrgb&w=800',
      imageAlt: 'Equipo profesional',
      eyebrow: 'Nuestra diferencia',
      title: 'Comprometidos con tu éxito',
      body: '<p>Nuestro equipo de profesionales se dedica a entender tu situación específica y brindarte la mejor asesoría posible.</p><p style="margin-top:1rem">Combinamos experiencia técnica con un trato cercano y personalizado.</p>',
      buttonText: 'Conocer al equipo',
      buttonUrl: '/equipo',
      imagePosition: 'right',
    },
  },
  {
    type: 'testimonials',
    data: {
      title: 'Lo que dicen nuestros clientes',
      background: 'gray',
      items: [
        { quote: 'Profesionalismo y dedicación que superaron mis expectativas.', author: 'Cliente Satisfecho', role: 'Empresa ABC' },
        { quote: 'Resolvieron mi caso de manera eficiente y transparente.', author: 'Otro Cliente', role: 'Particular' },
      ],
    },
  },
  { type: 'cta', data: { title: '¿Necesitas asesoría?', subtitle: 'La primera consulta es sin costo.', primaryButtonText: 'Agendar consulta', primaryButtonUrl: '/contacto', background: 'brand' } },
];

const despachoCasosBlocks: Block[] = [
  {
    type: 'hero',
    data: {
      eyebrow: 'Nuestro historial',
      title: 'Casos de éxito',
      subtitle: 'Resultados concretos para nuestros clientes.',
      align: 'center',
    },
  },
  {
    type: 'feature_grid',
    data: {
      title: 'Resultados que hablan',
      columns: 2,
      background: 'white',
      items: [
        { icon: '✅', title: 'Caso 1', description: 'Descripción breve del caso y el resultado obtenido para el cliente.' },
        { icon: '✅', title: 'Caso 2', description: 'Descripción breve del caso y el resultado obtenido para el cliente.' },
        { icon: '✅', title: 'Caso 3', description: 'Descripción breve del caso y el resultado obtenido para el cliente.' },
        { icon: '✅', title: 'Caso 4', description: 'Descripción breve del caso y el resultado obtenido para el cliente.' },
      ],
    },
  },
  { type: 'cta', data: { title: 'Consigue resultados similares', primaryButtonText: 'Contactar ahora', primaryButtonUrl: '/contacto', background: 'brand' } },
];

// ── Template C: Negocio Local ─────────────────────────────────────────────────

const localHomeBlocks: Block[] = [
  {
    type: 'hero',
    data: {
      eyebrow: 'Tu negocio de confianza',
      title: 'Calidad y servicio que marcan la diferencia',
      subtitle: 'Encuentra todo lo que necesitas con la atención personalizada que mereces.',
      primaryButtonText: 'Ver productos',
      primaryButtonUrl: '/productos',
      secondaryButtonText: 'Contáctanos',
      secondaryButtonUrl: '/contacto',
      align: 'center',
    },
  },
  {
    type: 'feature_grid',
    data: {
      eyebrow: 'Por qué elegirnos',
      title: 'Lo que nos hace especiales',
      columns: 3,
      background: 'white',
      items: [
        { icon: '⭐', title: 'Calidad garantizada', description: 'Todos nuestros productos y servicios cumplen los más altos estándares.' },
        { icon: '🚀', title: 'Entrega rápida', description: 'Atendemos tu solicitud en el menor tiempo posible.' },
        { icon: '💬', title: 'Atención personalizada', description: 'Cada cliente recibe atención directa y dedicada.' },
      ],
    },
  },
  {
    type: 'image_text',
    data: {
      imageUrl: 'https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg?auto=compress&cs=tinysrgb&w=800',
      imageAlt: 'Negocio local',
      eyebrow: 'Nuestra historia',
      title: 'Llevamos años sirviendo a nuestra comunidad',
      body: '<p>Somos un negocio local comprometido con la calidad y el servicio. Conocemos a nuestros clientes y nos adaptamos a sus necesidades.</p>',
      buttonText: 'Conocernos mejor',
      buttonUrl: '/nosotros',
      imagePosition: 'right',
    },
  },
  {
    type: 'testimonials',
    data: {
      title: 'Clientes felices',
      background: 'gray',
      items: [
        { quote: 'Excelente servicio y muy buena calidad. Siempre regreso.', author: 'Cliente Local', role: 'Cliente frecuente' },
      ],
    },
  },
  { type: 'cta', data: { title: '¿Listo para visitarnos?', subtitle: 'Estamos cerca de ti.', primaryButtonText: 'Ver ubicación', primaryButtonUrl: '/ubicacion', secondaryButtonText: 'Contactar', secondaryButtonUrl: '/contacto', background: 'brand' } },
];

const localPromoBlocks: Block[] = [
  {
    type: 'hero',
    data: {
      eyebrow: 'Ofertas especiales',
      title: 'Promociones del mes',
      subtitle: 'Aprovecha nuestras mejores ofertas por tiempo limitado.',
      align: 'center',
    },
  },
  {
    type: 'feature_grid',
    data: {
      title: 'Promociones vigentes',
      columns: 3,
      background: 'white',
      items: [
        { icon: '🏷️', title: 'Promoción 1', description: 'Descripción de la oferta y condiciones.' },
        { icon: '🏷️', title: 'Promoción 2', description: 'Descripción de la oferta y condiciones.' },
        { icon: '🏷️', title: 'Promoción 3', description: 'Descripción de la oferta y condiciones.' },
      ],
    },
  },
  { type: 'cta', data: { title: '¿Quieres más información?', primaryButtonText: 'Contactar', primaryButtonUrl: '/contacto', background: 'brand' } },
];

const localUbicacionBlocks: Block[] = [
  {
    type: 'hero',
    data: {
      eyebrow: 'Visítanos',
      title: '¿Dónde estamos?',
      subtitle: 'Encuéntranos fácilmente.',
      align: 'center',
    },
  },
  {
    type: 'text_section',
    data: {
      title: 'Dirección y horarios',
      body: '<p><strong>Dirección:</strong> Calle Principal 123, Col. Centro, Ciudad, C.P. 00000</p><p style="margin-top:0.75rem"><strong>Horario:</strong><br>Lunes a Viernes: 9:00 – 19:00 hrs<br>Sábados: 10:00 – 15:00 hrs</p><p style="margin-top:0.75rem"><strong>Teléfono:</strong> +52 55 0000 0000<br><strong>Correo:</strong> info@mi-negocio.mx</p>',
      align: 'left',
    },
  },
  {
    type: 'contact_form',
    data: {
      title: 'Envíanos un mensaje',
      fields: [
        { name: 'nombre', label: 'Nombre', type: 'text', placeholder: 'Tu nombre', required: true },
        { name: 'email', label: 'Correo', type: 'email', placeholder: 'correo@ejemplo.com', required: true },
        { name: 'mensaje', label: 'Mensaje', type: 'textarea', placeholder: 'Tu mensaje...', required: true },
      ],
      submitLabel: 'Enviar',
    },
  },
];

// ── Template definitions ──────────────────────────────────────────────────────

interface TemplatePage {
  title: string;
  slug: string;
  meta_title: string;
  meta_description: string;
  blocks: Block[];
  sort_order: number;
  semantic_keywords: string[];
  topical_entities: string[];
  ai_summary: string;
}

interface TemplateDefinition {
  name: string;
  slug: string;
  category: string;
  description: string;
  preview_image_url: string;
  primary_color: string;
  secondary_color: string;
  pages: TemplatePage[];
  seo: object;
  geo: object;
}

const TEMPLATES: TemplateDefinition[] = [
  {
    name: 'Agente de Seguros',
    slug: 'agente-seguros',
    category: 'servicios-profesionales',
    description: 'Sitio profesional para agentes de seguros independientes con páginas de servicios, FAQ y contacto.',
    preview_image_url: 'https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&w=800',
    primary_color: '#0F4C81',
    secondary_color: '#00A6A6',
    pages: [
      {
        title: 'Inicio', slug: 'home', sort_order: 1,
        meta_title: 'Agente de Seguros Profesional | Protección para ti y tu familia',
        meta_description: 'Asesoría personalizada en seguros de auto, vida, gastos médicos y empresas.',
        blocks: segurosHomeBlocks,
        semantic_keywords: ['seguros', 'agente de seguros', 'seguros de auto', 'seguros de vida', 'gastos médicos mayores', 'seguros en México'],
        topical_entities: ['protección financiera', 'seguros en México', 'asesoría patrimonial'],
        ai_summary: 'Agente de seguros independiente que ofrece asesoría personalizada para contratar seguros de auto, vida, gastos médicos mayores, hogar y empresas en México.',
      },
      {
        title: 'Servicios', slug: 'servicios', sort_order: 2,
        meta_title: 'Servicios de seguros | Auto, Vida, GMM y Empresas',
        meta_description: 'Conoce los seguros disponibles para personas, familias y empresas.',
        blocks: [
          { type: 'hero', data: { title: 'Servicios de seguros', subtitle: 'Cobertura para cada etapa de tu vida.', align: 'center' } },
          { type: 'feature_grid', data: { title: 'Tipos de seguros', columns: 3, background: 'white', items: [
            { icon: '🚗', title: 'Auto', description: 'Daños, robo y responsabilidad civil.' },
            { icon: '❤️', title: 'Vida', description: 'Protección para tus seres queridos.' },
            { icon: '🏥', title: 'Gastos Médicos', description: 'Atención hospitalaria de primer nivel.' },
            { icon: '🏠', title: 'Hogar', description: 'Protección para tu patrimonio.' },
            { icon: '🏢', title: 'Empresas', description: 'Cobertura integral para tu negocio.' },
            { icon: '✈️', title: 'Viajes', description: 'Asistencia internacional 24/7.' },
          ]}},
          { type: 'cta', data: { title: 'Solicita tu cotización', primaryButtonText: 'Contactar', primaryButtonUrl: '/contacto', background: 'brand' }},
        ],
        semantic_keywords: ['seguro de auto', 'seguro de vida', 'gastos médicos mayores', 'seguro de hogar'],
        topical_entities: ['coberturas de seguros', 'aseguradoras México'],
        ai_summary: 'Catálogo de servicios de seguros: auto, vida, gastos médicos mayores, hogar, empresas y viajes.',
      },
      {
        title: 'Nosotros', slug: 'nosotros', sort_order: 3,
        meta_title: 'Sobre mi asesoría de seguros',
        meta_description: 'Agente de seguros independiente con más de 10 años de experiencia.',
        blocks: [
          { type: 'hero', data: { title: 'Sobre mi asesoría', subtitle: 'Más de 10 años ayudando a personas y empresas.', align: 'center' } },
          { type: 'text_section', data: { title: '¿Quién soy?', body: '<p>Soy un agente de seguros independiente que trabaja para ti, no para una aseguradora. Mi objetivo es ayudarte a tomar decisiones claras e informadas.</p>' } },
          { type: 'feature_grid', data: { title: '¿Cómo trabajo?', columns: 2, background: 'gray', items: [
            { icon: '👤', title: 'Atención personalizada', description: 'Analizo tu perfil y necesidades.' },
            { icon: '📊', title: 'Comparación', description: 'Trabajo con múltiples aseguradoras.' },
            { icon: '🛡️', title: 'Apoyo en siniestros', description: 'Te acompaño cuando más me necesitas.' },
            { icon: '🔄', title: 'Seguimiento', description: 'Revisiones periódicas de tu cobertura.' },
          ]}},
          { type: 'cta', data: { title: 'Hablemos', primaryButtonText: 'Contactar', primaryButtonUrl: '/contacto', background: 'brand' }},
        ],
        semantic_keywords: ['agente de seguros independiente', 'asesor de seguros'],
        topical_entities: ['asesoría de seguros', 'independencia financiera'],
        ai_summary: 'Agente de seguros independiente con experiencia en asesoría personalizada y acompañamiento en siniestros.',
      },
      {
        title: 'Contacto', slug: 'contacto', sort_order: 4,
        meta_title: 'Contacto | Solicita tu asesoría gratuita',
        meta_description: 'Agenda tu asesoría sin costo. Respondemos en menos de 24 horas.',
        blocks: segurosContactoBlocks,
        semantic_keywords: ['contacto agente de seguros', 'asesoría gratuita'],
        topical_entities: ['contacto', 'asesoría'],
        ai_summary: 'Formulario de contacto para solicitar asesoría gratuita con un agente de seguros.',
      },
      {
        title: 'Preguntas Frecuentes', slug: 'preguntas', sort_order: 5,
        meta_title: 'FAQ | Preguntas frecuentes sobre seguros',
        meta_description: 'Resuelve tus dudas sobre seguros y cómo funciona la asesoría.',
        blocks: segurosFaqBlocks,
        semantic_keywords: ['preguntas frecuentes seguros', 'FAQ seguros'],
        topical_entities: ['dudas sobre seguros', 'preguntas seguros México'],
        ai_summary: 'Respuestas a las preguntas más frecuentes sobre seguros en México y el proceso de asesoría.',
      },
    ],
    seo: { language: 'es-MX', locale: 'es_MX' },
    geo: { industry: 'seguros', region: 'México', serviceType: 'asesoría financiera' },
  },
  {
    name: 'Despacho Profesional',
    slug: 'despacho-profesional',
    category: 'servicios-profesionales',
    description: 'Sitio elegante para despachos profesionales: abogados, contadores, consultores.',
    preview_image_url: 'https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg?auto=compress&cs=tinysrgb&w=800',
    primary_color: '#1e3a5f',
    secondary_color: '#c9a84c',
    pages: [
      { title: 'Inicio', slug: 'home', sort_order: 1, meta_title: 'Despacho Profesional | Expertos a tu servicio', meta_description: 'Servicios profesionales especializados con años de experiencia y resultados comprobados.', blocks: despachoHomeBlocks, semantic_keywords: ['despacho profesional', 'asesoría legal', 'consultoría'], topical_entities: ['servicios profesionales', 'asesoría especializada'], ai_summary: 'Despacho de servicios profesionales con experiencia en múltiples áreas de práctica.' },
      { title: 'Servicios', slug: 'servicios', sort_order: 2, meta_title: 'Servicios | Áreas de práctica', meta_description: 'Conoce nuestras áreas de especialidad y cómo podemos ayudarte.', blocks: [{ type: 'hero', data: { title: 'Nuestras áreas de práctica', subtitle: 'Especialistas en lo que más necesitas.', align: 'center' } }, { type: 'feature_grid', data: { title: 'Servicios', columns: 3, background: 'white', items: [{ icon: '⚖️', title: 'Servicio 1', description: 'Descripción.' }, { icon: '📋', title: 'Servicio 2', description: 'Descripción.' }, { icon: '🏛️', title: 'Servicio 3', description: 'Descripción.' }] } }, { type: 'cta', data: { title: 'Consulta sin costo', primaryButtonText: 'Agendar', primaryButtonUrl: '/contacto', background: 'brand' } }], semantic_keywords: [], topical_entities: [], ai_summary: '' },
      { title: 'Equipo', slug: 'equipo', sort_order: 3, meta_title: 'Nuestro equipo | Profesionales especializados', meta_description: 'Conoce al equipo de profesionales que te brindará asesoría.', blocks: [{ type: 'hero', data: { title: 'Nuestro equipo', subtitle: 'Profesionales comprometidos con tu éxito.', align: 'center' } }, { type: 'feature_grid', data: { title: 'El equipo', columns: 3, background: 'white', items: [{ icon: '👤', title: 'Profesional 1', description: 'Especialidad y experiencia.' }, { icon: '👤', title: 'Profesional 2', description: 'Especialidad y experiencia.' }, { icon: '👤', title: 'Profesional 3', description: 'Especialidad y experiencia.' }] } }], semantic_keywords: [], topical_entities: [], ai_summary: '' },
      { title: 'Casos de Éxito', slug: 'casos', sort_order: 4, meta_title: 'Casos de éxito | Resultados reales', meta_description: 'Conoce algunos de los resultados obtenidos para nuestros clientes.', blocks: despachoCasosBlocks, semantic_keywords: [], topical_entities: [], ai_summary: '' },
      { title: 'Contacto', slug: 'contacto', sort_order: 5, meta_title: 'Contacto | Primera consulta sin costo', meta_description: 'Agenda tu primera consulta gratuita.', blocks: [{ type: 'hero', data: { title: 'Contáctanos', subtitle: 'La primera consulta es sin costo.', align: 'center' } }, { type: 'contact_form', data: { title: 'Agendar consulta', fields: [{ name: 'nombre', label: 'Nombre', type: 'text', required: true }, { name: 'email', label: 'Correo', type: 'email', required: true }, { name: 'asunto', label: 'Asunto', type: 'text' }, { name: 'mensaje', label: 'Mensaje', type: 'textarea' }], submitLabel: 'Enviar' } }], semantic_keywords: [], topical_entities: [], ai_summary: '' },
    ],
    seo: { language: 'es-MX' },
    geo: { industry: 'servicios profesionales', region: 'México' },
  },
  {
    name: 'Negocio Local',
    slug: 'negocio-local',
    category: 'negocios-locales',
    description: 'Sitio completo para tiendas, restaurantes, clínicas y cualquier negocio con presencia local.',
    preview_image_url: 'https://images.pexels.com/photos/1267320/pexels-photo-1267320.jpeg?auto=compress&cs=tinysrgb&w=800',
    primary_color: '#16a34a',
    secondary_color: '#ea580c',
    pages: [
      { title: 'Inicio', slug: 'home', sort_order: 1, meta_title: 'Negocio Local | Calidad y servicio cerca de ti', meta_description: 'Tu negocio de confianza con la mejor atención y productos de calidad.', blocks: localHomeBlocks, semantic_keywords: ['negocio local', 'tienda local', 'servicio personalizado'], topical_entities: ['comercio local', 'atención al cliente'], ai_summary: 'Negocio local con enfoque en calidad, atención personalizada y servicio a la comunidad.' },
      { title: 'Productos y Servicios', slug: 'productos', sort_order: 2, meta_title: 'Productos y Servicios', meta_description: 'Conoce nuestra oferta de productos y servicios.', blocks: [{ type: 'hero', data: { title: 'Productos y servicios', subtitle: 'Todo lo que necesitas en un solo lugar.', align: 'center' } }, { type: 'feature_grid', data: { title: 'Nuestra oferta', columns: 3, background: 'white', items: [{ icon: '📦', title: 'Producto 1', description: 'Descripción del producto.' }, { icon: '📦', title: 'Producto 2', description: 'Descripción del producto.' }, { icon: '📦', title: 'Producto 3', description: 'Descripción del producto.' }] } }, { type: 'cta', data: { title: '¿Te interesa algún producto?', primaryButtonText: 'Contactar', primaryButtonUrl: '/contacto', background: 'brand' } }], semantic_keywords: [], topical_entities: [], ai_summary: '' },
      { title: 'Promociones', slug: 'promociones', sort_order: 3, meta_title: 'Promociones del mes', meta_description: 'Aprovecha nuestras mejores ofertas.', blocks: localPromoBlocks, semantic_keywords: [], topical_entities: [], ai_summary: '' },
      { title: 'Ubicación', slug: 'ubicacion', sort_order: 4, meta_title: 'Ubicación y horarios', meta_description: 'Encuéntranos fácilmente. Horarios y dirección.', blocks: localUbicacionBlocks, semantic_keywords: [], topical_entities: [], ai_summary: '' },
      { title: 'Contacto', slug: 'contacto', sort_order: 5, meta_title: 'Contacto', meta_description: 'Escríbenos o llámanos. Atendemos con gusto.', blocks: [{ type: 'contact_form', data: { title: 'Contáctanos', fields: [{ name: 'nombre', label: 'Nombre', type: 'text', required: true }, { name: 'email', label: 'Correo', type: 'email', required: true }, { name: 'mensaje', label: 'Mensaje', type: 'textarea', required: true }], submitLabel: 'Enviar mensaje' } }], semantic_keywords: [], topical_entities: [], ai_summary: '' },
    ],
    seo: { language: 'es-MX' },
    geo: { industry: 'comercio local', region: 'México' },
  },
];

const CATEGORIES = [
  { name: 'Servicios Profesionales', slug: 'servicios-profesionales', description: 'Abogados, contadores, asesores, agentes', sort_order: 1 },
  { name: 'Negocios Locales', slug: 'negocios-locales', description: 'Tiendas, restaurantes, clínicas, salones', sort_order: 2 },
  { name: 'General', slug: 'general', description: 'Plantillas de uso general', sort_order: 3 },
];

export async function seedSiteTemplates(): Promise<{ created: number; skipped: number }> {
  const supabase = createClient();
  const sb = supabase as unknown as { from: (t: string) => unknown };

  let created = 0;
  let skipped = 0;

  // Seed categories
  for (const cat of CATEGORIES) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: existing } = await (sb.from('site_template_categories') as any)
      .select('id').eq('slug', cat.slug).maybeSingle();
    if (!existing) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (sb.from('site_template_categories') as any).insert(cat);
    }
  }

  // Seed templates
  for (const tmpl of TEMPLATES) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: existing } = await (sb.from('site_templates') as any)
      .select('id').eq('slug', tmpl.slug).maybeSingle();

    if (existing) {
      skipped++;
      continue;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (sb.from('site_templates') as any).insert({
      name: tmpl.name,
      slug: tmpl.slug,
      category: tmpl.category,
      description: tmpl.description,
      preview_image_url: tmpl.preview_image_url,
      primary_color: tmpl.primary_color,
      secondary_color: tmpl.secondary_color,
      default_pages: tmpl.pages,
      default_seo: tmpl.seo,
      default_geo: tmpl.geo,
      status: 'published',
    });

    if (!error) created++;
  }

  return { created, skipped };
}

export { TEMPLATES };
