import type { Site } from '@/lib/supabase/types';

interface Props {
  site: Site;
}

export function SiteNotPublished({ site }: Props) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 text-white text-2xl font-bold"
          style={{ backgroundColor: site.primary_color }}
        >
          {site.name.charAt(0).toUpperCase()}
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{site.name}</h1>
        <p className="text-gray-500 mb-8">
          Este sitio aún no está publicado. Vuelve pronto.
        </p>
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 rounded-full text-sm font-medium border border-amber-200">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          Próximamente
        </div>
        <div className="mt-8 pt-8 border-t border-gray-200">
          <p className="text-xs text-gray-300">
            Desarrollado con <span className="font-medium">AI Website OS</span>
          </p>
        </div>
      </div>
    </div>
  );
}
