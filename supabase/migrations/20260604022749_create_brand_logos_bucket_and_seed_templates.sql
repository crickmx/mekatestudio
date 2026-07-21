/*
  # Create brand-logos storage bucket and seed site templates

  1. Storage
     - Creates 'brand-logos' public bucket for brand logo uploads
     - Authenticated users can upload/update their own logos
     - Anyone can read (logos appear on public sites)

  2. Templates - seeds 3 site templates:
     - Agente de Seguros (professional services)
     - Despacho Profesional (professional services)  
     - Negocio Local (local business)
*/

-- Create the brand-logos bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'brand-logos',
  'brand-logos',
  true,
  5242880,  -- 5MB limit
  ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: authenticated users can upload to their own folder
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Users can upload brand logos' AND tablename = 'objects' AND schemaname = 'storage'
  ) THEN
    CREATE POLICY "Users can upload brand logos"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'brand-logos' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Users can update brand logos' AND tablename = 'objects' AND schemaname = 'storage'
  ) THEN
    CREATE POLICY "Users can update brand logos"
      ON storage.objects FOR UPDATE
      TO authenticated
      USING (bucket_id = 'brand-logos' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can read brand logos' AND tablename = 'objects' AND schemaname = 'storage'
  ) THEN
    CREATE POLICY "Anyone can read brand logos"
      ON storage.objects FOR SELECT
      TO public
      USING (bucket_id = 'brand-logos');
  END IF;
END $$;

-- Seed template categories
INSERT INTO site_template_categories (name, slug, description, sort_order)
VALUES
  ('Servicios Profesionales', 'servicios-profesionales', 'Abogados, contadores, asesores, agentes', 1),
  ('Negocios Locales', 'negocios-locales', 'Tiendas, restaurantes, clínicas, salones', 2),
  ('General', 'general', 'Plantillas de uso general', 3)
ON CONFLICT (slug) DO NOTHING;

-- Seed 3 site templates
INSERT INTO site_templates (name, slug, category, description, preview_image_url, primary_color, secondary_color, default_pages, default_seo, default_geo, status)
VALUES (
  'Agente de Seguros',
  'agente-seguros',
  'servicios-profesionales',
  'Sitio profesional para agentes de seguros independientes con páginas de servicios, FAQ y contacto.',
  'https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&w=800',
  '#0F4C81',
  '#00A6A6',
  '[
    {
      "title": "Inicio", "slug": "home", "sort_order": 1,
      "meta_title": "Agente de Seguros Profesional | Protección para ti y tu familia",
      "meta_description": "Asesoría personalizada en seguros de auto, vida, gastos médicos y empresas.",
      "blocks": [
        {"type": "hero", "data": {"eyebrow": "Asesoría profesional en seguros", "title": "Seguros claros, asesoría cercana y protección real", "subtitle": "Te ayudo a encontrar el seguro ideal para proteger tu auto, tu salud, tu familia y tu patrimonio.", "primaryButtonText": "Solicitar asesoría", "primaryButtonUrl": "/contacto", "secondaryButtonText": "Ver servicios", "secondaryButtonUrl": "/servicios", "align": "center"}},
        {"type": "feature_grid", "data": {"eyebrow": "Lo que ofrezco", "title": "¿Qué seguros puedo ayudarte a contratar?", "columns": 3, "background": "white", "items": [{"icon": "🚗", "title": "Auto", "description": "Protege tu vehículo ante accidentes, robo y daños a terceros."}, {"icon": "❤️", "title": "Vida", "description": "Garantiza el bienestar de tu familia con la cobertura correcta."}, {"icon": "🏥", "title": "Gastos Médicos", "description": "Accede a la mejor atención médica sin comprometer tu patrimonio."}, {"icon": "🏠", "title": "Hogar", "description": "Protege tu casa ante incendios, robos y fenómenos naturales."}, {"icon": "🏢", "title": "Empresas", "description": "Soluciones para proteger tu negocio, empleados y activos."}, {"icon": "✈️", "title": "Viajes", "description": "Viaja con tranquilidad con cobertura médica internacional."}]}},
        {"type": "testimonials", "data": {"eyebrow": "Clientes satisfechos", "title": "Lo que dicen quienes ya me eligieron", "background": "gray", "items": [{"quote": "La atención fue excelente. Me explicó todo con claridad y encontré el seguro ideal para mi familia.", "author": "María González", "role": "Cliente desde 2022"}, {"quote": "Cuando tuve un accidente, me acompañó en todo el proceso de reclamación sin complicaciones.", "author": "Carlos Mendoza", "role": "Cliente desde 2021"}]}},
        {"type": "cta", "data": {"title": "¿Listo para protegerte?", "subtitle": "Una llamada de 15 minutos puede ahorrarte miles de pesos y darte mucha tranquilidad.", "primaryButtonText": "Solicita una asesoría sin costo", "primaryButtonUrl": "/contacto", "background": "brand"}}
      ]
    },
    {
      "title": "Contacto", "slug": "contacto", "sort_order": 2,
      "meta_title": "Contacto | Solicita tu asesoría gratuita",
      "meta_description": "Agenda tu asesoría sin costo. Respondemos en menos de 24 horas.",
      "blocks": [
        {"type": "hero", "data": {"eyebrow": "Estoy aquí para ayudarte", "title": "Solicita tu asesoría sin costo", "subtitle": "Completa el formulario y me pongo en contacto contigo en menos de 24 horas.", "align": "center"}},
        {"type": "contact_form", "data": {"title": "Cuéntame qué necesitas", "showContactInfo": true, "email": "agente@mi-sitio.mx", "phone": "+52 55 0000 0000", "fields": [{"name": "nombre", "label": "Nombre completo", "type": "text", "placeholder": "Tu nombre", "required": true}, {"name": "email", "label": "Correo electrónico", "type": "email", "placeholder": "correo@ejemplo.com", "required": true}, {"name": "telefono", "label": "Teléfono", "type": "tel", "placeholder": "+52 55 0000 0000"}, {"name": "seguro", "label": "Tipo de seguro", "type": "select", "options": ["Auto", "Vida", "Gastos Médicos", "Hogar", "Empresas", "Otro"]}, {"name": "mensaje", "label": "Mensaje", "type": "textarea", "placeholder": "Cuéntame tu situación..."}], "submitLabel": "Enviar solicitud", "successMessage": "Gracias, te contactaré en menos de 24 horas."}}
      ]
    },
    {
      "title": "Preguntas Frecuentes", "slug": "preguntas", "sort_order": 3,
      "meta_title": "FAQ | Preguntas frecuentes sobre seguros",
      "meta_description": "Resuelve tus dudas sobre seguros y cómo funciona la asesoría.",
      "blocks": [
        {"type": "hero", "data": {"eyebrow": "Todo lo que necesitas saber", "title": "Preguntas frecuentes sobre seguros", "subtitle": "Resuelve tus dudas antes de contratar.", "align": "center"}},
        {"type": "faq", "data": {"title": "Preguntas frecuentes", "items": [{"question": "¿Cuánto cuesta tu asesoría?", "answer": "Mi asesoría es completamente gratuita. La comisión la paga la aseguradora."}, {"question": "¿Con qué aseguradoras trabajas?", "answer": "Trabajo con las principales aseguradoras del mercado para ofrecerte siempre la mejor opción."}, {"question": "¿Puedo cambiar mi seguro actual?", "answer": "Sí, puedo revisar tu póliza actual y comparar si hay mejores opciones disponibles."}, {"question": "¿Qué pasa si tengo un siniestro?", "answer": "Te acompaño en todo el proceso de reclamación hasta que recibas tu indemnización."}]}},
        {"type": "cta", "data": {"title": "¿Tienes más preguntas?", "primaryButtonText": "Contáctame", "primaryButtonUrl": "/contacto", "background": "brand"}}
      ]
    }
  ]'::jsonb,
  '{"language": "es-MX", "locale": "es_MX"}'::jsonb,
  '{"industry": "seguros", "region": "México", "serviceType": "asesoría financiera"}'::jsonb,
  'published'
),
(
  'Despacho Profesional',
  'despacho-profesional',
  'servicios-profesionales',
  'Sitio elegante para despachos profesionales: abogados, contadores, consultores.',
  'https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg?auto=compress&cs=tinysrgb&w=800',
  '#1e3a5f',
  '#c9a84c',
  '[
    {
      "title": "Inicio", "slug": "home", "sort_order": 1,
      "meta_title": "Despacho Profesional | Expertos a tu servicio",
      "meta_description": "Servicios profesionales especializados con años de experiencia y resultados comprobados.",
      "blocks": [
        {"type": "hero", "data": {"eyebrow": "Despacho de servicios profesionales", "title": "Soluciones expertas para proteger tus intereses", "subtitle": "Brindamos asesoría especializada con décadas de experiencia y resultados probados.", "primaryButtonText": "Consulta inicial", "primaryButtonUrl": "/contacto", "secondaryButtonText": "Nuestros servicios", "secondaryButtonUrl": "/servicios", "align": "center"}},
        {"type": "feature_grid", "data": {"eyebrow": "Áreas de práctica", "title": "Servicios especializados", "columns": 3, "background": "white", "items": [{"icon": "⚖️", "title": "Área principal 1", "description": "Descripción del servicio y cómo beneficia a tus clientes."}, {"icon": "📋", "title": "Área principal 2", "description": "Descripción del servicio y cómo beneficia a tus clientes."}, {"icon": "🏛️", "title": "Área principal 3", "description": "Descripción del servicio y cómo beneficia a tus clientes."}]}},
        {"type": "image_text", "data": {"imageUrl": "https://images.pexels.com/photos/3184360/pexels-photo-3184360.jpeg?auto=compress&cs=tinysrgb&w=800", "imageAlt": "Equipo profesional", "eyebrow": "Nuestra diferencia", "title": "Comprometidos con tu éxito", "body": "<p>Nuestro equipo de profesionales se dedica a entender tu situación específica y brindarte la mejor asesoría posible.</p>", "buttonText": "Conocer al equipo", "buttonUrl": "/equipo", "imagePosition": "right"}},
        {"type": "testimonials", "data": {"title": "Lo que dicen nuestros clientes", "background": "gray", "items": [{"quote": "Profesionalismo y dedicación que superaron mis expectativas.", "author": "Cliente Satisfecho", "role": "Empresa ABC"}, {"quote": "Resolvieron mi caso de manera eficiente y transparente.", "author": "Otro Cliente", "role": "Particular"}]}},
        {"type": "cta", "data": {"title": "¿Necesitas asesoría?", "subtitle": "La primera consulta es sin costo.", "primaryButtonText": "Agendar consulta", "primaryButtonUrl": "/contacto", "background": "brand"}}
      ]
    },
    {
      "title": "Servicios", "slug": "servicios", "sort_order": 2,
      "meta_title": "Servicios | Áreas de práctica",
      "meta_description": "Conoce nuestras áreas de especialidad y cómo podemos ayudarte.",
      "blocks": [
        {"type": "hero", "data": {"title": "Nuestras áreas de práctica", "subtitle": "Especialistas en lo que más necesitas.", "align": "center"}},
        {"type": "feature_grid", "data": {"title": "Servicios", "columns": 3, "background": "white", "items": [{"icon": "⚖️", "title": "Servicio 1", "description": "Descripción detallada del servicio."}, {"icon": "📋", "title": "Servicio 2", "description": "Descripción detallada del servicio."}, {"icon": "🏛️", "title": "Servicio 3", "description": "Descripción detallada del servicio."}]}},
        {"type": "cta", "data": {"title": "Consulta sin costo", "primaryButtonText": "Agendar", "primaryButtonUrl": "/contacto", "background": "brand"}}
      ]
    },
    {
      "title": "Contacto", "slug": "contacto", "sort_order": 3,
      "meta_title": "Contacto | Primera consulta sin costo",
      "meta_description": "Agenda tu primera consulta gratuita.",
      "blocks": [
        {"type": "hero", "data": {"title": "Contáctanos", "subtitle": "La primera consulta es sin costo.", "align": "center"}},
        {"type": "contact_form", "data": {"title": "Agendar consulta", "fields": [{"name": "nombre", "label": "Nombre", "type": "text", "required": true}, {"name": "email", "label": "Correo", "type": "email", "required": true}, {"name": "asunto", "label": "Asunto", "type": "text"}, {"name": "mensaje", "label": "Mensaje", "type": "textarea"}], "submitLabel": "Enviar"}}
      ]
    }
  ]'::jsonb,
  '{"language": "es-MX"}'::jsonb,
  '{"industry": "servicios profesionales", "region": "México"}'::jsonb,
  'published'
),
(
  'Negocio Local',
  'negocio-local',
  'negocios-locales',
  'Sitio completo para tiendas, restaurantes, clínicas y cualquier negocio con presencia local.',
  'https://images.pexels.com/photos/1267320/pexels-photo-1267320.jpeg?auto=compress&cs=tinysrgb&w=800',
  '#16a34a',
  '#ea580c',
  '[
    {
      "title": "Inicio", "slug": "home", "sort_order": 1,
      "meta_title": "Negocio Local | Calidad y servicio cerca de ti",
      "meta_description": "Tu negocio de confianza con la mejor atención y productos de calidad.",
      "blocks": [
        {"type": "hero", "data": {"eyebrow": "Tu negocio de confianza", "title": "Calidad y servicio que marcan la diferencia", "subtitle": "Encuentra todo lo que necesitas con la atención personalizada que mereces.", "primaryButtonText": "Ver productos", "primaryButtonUrl": "/productos", "secondaryButtonText": "Contáctanos", "secondaryButtonUrl": "/contacto", "align": "center"}},
        {"type": "feature_grid", "data": {"eyebrow": "Por qué elegirnos", "title": "Lo que nos hace especiales", "columns": 3, "background": "white", "items": [{"icon": "⭐", "title": "Calidad garantizada", "description": "Todos nuestros productos y servicios cumplen los más altos estándares."}, {"icon": "🚀", "title": "Entrega rápida", "description": "Atendemos tu solicitud en el menor tiempo posible."}, {"icon": "💬", "title": "Atención personalizada", "description": "Cada cliente recibe atención directa y dedicada."}]}},
        {"type": "image_text", "data": {"imageUrl": "https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg?auto=compress&cs=tinysrgb&w=800", "imageAlt": "Negocio local", "eyebrow": "Nuestra historia", "title": "Llevamos años sirviendo a nuestra comunidad", "body": "<p>Somos un negocio local comprometido con la calidad y el servicio. Conocemos a nuestros clientes y nos adaptamos a sus necesidades.</p>", "buttonText": "Conocernos mejor", "buttonUrl": "/nosotros", "imagePosition": "right"}},
        {"type": "testimonials", "data": {"title": "Clientes felices", "background": "gray", "items": [{"quote": "Excelente servicio y muy buena calidad. Siempre regreso.", "author": "Cliente Local", "role": "Cliente frecuente"}]}},
        {"type": "cta", "data": {"title": "¿Listo para visitarnos?", "subtitle": "Estamos cerca de ti.", "primaryButtonText": "Ver ubicación", "primaryButtonUrl": "/ubicacion", "secondaryButtonText": "Contactar", "secondaryButtonUrl": "/contacto", "background": "brand"}}
      ]
    },
    {
      "title": "Productos y Servicios", "slug": "productos", "sort_order": 2,
      "meta_title": "Productos y Servicios",
      "meta_description": "Conoce nuestra oferta de productos y servicios.",
      "blocks": [
        {"type": "hero", "data": {"title": "Productos y servicios", "subtitle": "Todo lo que necesitas en un solo lugar.", "align": "center"}},
        {"type": "feature_grid", "data": {"title": "Nuestra oferta", "columns": 3, "background": "white", "items": [{"icon": "📦", "title": "Producto 1", "description": "Descripción del producto."}, {"icon": "📦", "title": "Producto 2", "description": "Descripción del producto."}, {"icon": "📦", "title": "Producto 3", "description": "Descripción del producto."}]}},
        {"type": "cta", "data": {"title": "¿Te interesa algún producto?", "primaryButtonText": "Contactar", "primaryButtonUrl": "/contacto", "background": "brand"}}
      ]
    },
    {
      "title": "Contacto", "slug": "contacto", "sort_order": 3,
      "meta_title": "Contacto",
      "meta_description": "Escríbenos o llámanos. Atendemos con gusto.",
      "blocks": [
        {"type": "contact_form", "data": {"title": "Contáctanos", "fields": [{"name": "nombre", "label": "Nombre", "type": "text", "required": true}, {"name": "email", "label": "Correo", "type": "email", "required": true}, {"name": "mensaje", "label": "Mensaje", "type": "textarea", "required": true}], "submitLabel": "Enviar mensaje"}}
      ]
    }
  ]'::jsonb,
  '{"language": "es-MX"}'::jsonb,
  '{"industry": "comercio local", "region": "México"}'::jsonb,
  'published'
)
ON CONFLICT (slug) DO NOTHING;
