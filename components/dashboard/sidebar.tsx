'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, Globe, Plus, Sparkles, Download,
  LogOut, ChevronRight, Cpu, BookOpen, Bot, Library, X, Layers,
} from 'lucide-react';
const LOGO_URL = 'https://mekate.mx/wp-content/uploads/2021/05/Recurso-6.png';
import { useAuth } from '@/lib/auth/context';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const navSections = [
  {
    label: 'Content Factory',
    accent: '#10b981',
    items: [
      { href: '/dashboard/content', label: 'Inicio', icon: Cpu, exact: true },
      { href: '/dashboard/content/brands', label: 'Marcas', icon: BookOpen, exact: false },
      { href: '/dashboard/content/assets', label: 'Assets', icon: Layers, exact: false },
      { href: '/dashboard/content/robots', label: 'Robots', icon: Bot, exact: false },
      { href: '/dashboard/content/generate', label: 'Generar', icon: Sparkles, exact: false },
      { href: '/dashboard/content/library', label: 'Biblioteca', icon: Library, exact: false },
    ],
  },
  {
    label: 'Web Creator',
    accent: '#F97316',
    items: [
      { href: '/dashboard/sites', label: 'Mis Sitios', icon: Globe, exact: false },
      { href: '/dashboard/sites/new', label: 'Nuevo Sitio', icon: Plus, exact: true },
      { href: '/dashboard/sites/ai-new', label: 'Crear con IA', icon: Sparkles, exact: true },
      { href: '/dashboard/sites/import', label: 'Importar Sitio', icon: Download, exact: true },
    ],
  },
];

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export function Sidebar({ open = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    toast.success('Sesión cerrada');
    router.push('/login');
  };

  const isActive = (href: string, exact: boolean) => {
    const cleanHref = href.split('?')[0];
    if (exact) return pathname === cleanHref;
    if (cleanHref === '/dashboard/sites') {
      return pathname.startsWith('/dashboard/sites') &&
        !pathname.startsWith('/dashboard/sites/new') &&
        !pathname.startsWith('/dashboard/sites/ai-new') &&
        !pathname.startsWith('/dashboard/sites/import');
    }
    if (cleanHref === '/dashboard/content') {
      return pathname === '/dashboard/content';
    }
    return pathname.startsWith(cleanHref);
  };

  const initials = user?.email?.charAt(0).toUpperCase() ?? 'U';

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 w-64 flex flex-col z-30 select-none transition-transform duration-300',
        'md:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
      )}
      style={{ background: 'linear-gradient(180deg, #171717 0%, #0f0f0f 100%)' }}
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-5 border-b border-white/[0.06] shrink-0">
        <Link href="/dashboard" className="flex items-center flex-1" onClick={onClose}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={LOGO_URL}
            alt="Mekate"
            className="h-8 w-auto object-contain"
            style={{ filter: 'brightness(0) invert(1)' }}
          />
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="md:hidden p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Cerrar menú"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
        {/* Dashboard general */}
        <div className="space-y-0.5">
          <NavItem
            href="/dashboard"
            label="Dashboard"
            icon={LayoutDashboard}
            active={pathname === '/dashboard'}
            accent="#F97316"
            onClose={onClose}
          />
        </div>

        {navSections.map(section => (
          <div key={section.label}>
            <div className="flex items-center gap-2 px-3 mb-2">
              <p className="text-[10px] font-semibold tracking-widest uppercase" style={{ color: '#555' }}>
                {section.label}
              </p>
              <div className="flex-1 h-px" style={{ background: `${section.accent}33` }} />
            </div>
            <div className="space-y-0.5">
              {section.items.map(({ href, label, icon: Icon, exact }) => (
                <NavItem
                  key={href}
                  href={href}
                  label={label}
                  icon={Icon}
                  active={isActive(href, exact)}
                  accent={section.accent}
                  onClose={onClose}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-white/[0.06] shrink-0">
        <div className="flex items-center gap-3 px-2 py-2 mb-0.5">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-xs text-white"
            style={{ background: 'linear-gradient(135deg, #10b981, #F97316)' }}
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-white truncate">{user?.email}</p>
            <p className="text-[10px] text-zinc-500">Mekate Studio</p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-200 transition-all duration-200"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}

function NavItem({
  href, label, icon: Icon, active, accent, onClose,
}: {
  href: string;
  label: string;
  icon: React.ElementType;
  active: boolean;
  accent: string;
  onClose?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClose}
      className={cn(
        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative',
        active ? 'text-white' : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]',
      )}
    >
      {active && (
        <span
          className="absolute inset-0 rounded-xl"
          style={{
            background: `linear-gradient(135deg, ${accent}22 0%, ${accent}10 100%)`,
            border: `1px solid ${accent}38`,
          }}
        />
      )}
      <Icon
        className="w-4 h-4 flex-shrink-0 relative z-10 transition-colors"
        style={active ? { color: accent } : undefined}
      />
      <span className="relative z-10">{label}</span>
      {active && (
        <ChevronRight className="w-3.5 h-3.5 ml-auto relative z-10" style={{ color: accent }} />
      )}
    </Link>
  );
}
