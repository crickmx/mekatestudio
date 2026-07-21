import Link from 'next/link';
import { Globe } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Globe className="w-8 h-8 text-blue-400" />
        </div>
        <p className="text-6xl font-bold text-gray-100 mb-2">404</p>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">Página no encontrada</h1>
        <p className="text-gray-500 text-sm mb-8">
          La página que buscas no existe o fue movida.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/"
            className="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors text-sm"
          >
            Ir al inicio
          </Link>
          <Link
            href="/dashboard"
            className="border border-gray-200 text-gray-600 px-5 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition-colors text-sm"
          >
            Panel de control
          </Link>
        </div>
      </div>
    </div>
  );
}
