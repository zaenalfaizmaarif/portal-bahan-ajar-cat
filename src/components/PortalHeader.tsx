import { LogOut } from 'lucide-react';

export type PortalView = 'dashboard' | 'belajar' | 'cat';

interface PortalHeaderProps {
  activeView: PortalView;
  onNavigate: (view: PortalView) => void;
  onLogout: () => void;
}

const NAV_ITEMS: { id: PortalView; label: string }[] = [
  { id: 'dashboard', label: 'Ringkasan' },
  { id: 'belajar', label: 'Mode Belajar' },
  { id: 'cat', label: 'Simulasi CAT' },
];

export function PortalHeader({
  activeView,
  onNavigate,
  onLogout,
}: PortalHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F172A] hover:text-[#0D6E4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          CAT TPP Subang
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="flex items-center gap-4 sm:gap-7 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#0D6E4E]'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[11px] sm:-bottom-[9px] h-0.5 bg-[#0D6E4E]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
