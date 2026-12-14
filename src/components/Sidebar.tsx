import {
  Bookmark,
  BookOpen,
  GitCompareArrows,
  Layers,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { ActiveSection } from '../types/music';

interface SidebarProps {
  activeSection: ActiveSection;
  onSelect: (section: ActiveSection) => void;
  savedCount: number;
  catalogCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveSection;
  label: string;
  icon: typeof SlidersHorizontal;
}> = [
  { id: 'architect', label: 'Промпт-архитектор', icon: SlidersHorizontal },
  { id: 'batch', label: 'Генератор каталога', icon: Layers },
  { id: 'compare', label: 'До и после', icon: GitCompareArrows },
  { id: 'playbook', label: 'Сетка и улучшения', icon: BookOpen },
  { id: 'library', label: 'Библиотека', icon: Bookmark },
];

export function Sidebar({
  activeSection,
  onSelect,
  savedCount,
  catalogCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (id: ActiveSection) => {
    onSelect(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#18191B]/35 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Основная навигация"
        className={`fixed inset-y-0 left-0 z-50 flex w-[256px] flex-col border-r border-[#E2E2DC] bg-[#FFFFFF] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E2E2DC] px-6">
          <button
            type="button"
            onClick={() => handleSelect('architect')}
            className="text-left text-[19px] font-bold tracking-[-0.025em] text-[#18191B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            LobbyFlow
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1.5 text-[#5A5D62] hover:bg-[#F0F0EC] hover:text-[#18191B] lg:hidden"
            aria-label="Закрыть меню"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const trailingCount =
              item.id === 'library' && savedCount > 0
                ? savedCount
                : item.id === 'batch'
                  ? catalogCount
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-[14px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#1F4B43] text-[#FFFFFF]'
                    : 'text-[#4B4E53] hover:bg-[#F0F0EC] hover:text-[#18191B]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {trailingCount !== null && (
                  <span
                    className={`font-mono text-[12px] tabular-nums shrink-0 ${
                      isActive ? 'text-[#FFFFFF]/80' : 'text-[#7A7D82]'
                    }`}
                  >
                    {trailingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#E2E2DC] px-6 py-4 text-[12px] leading-relaxed text-[#6B6E73]">
          <p className="font-medium text-[#18191B]">Профиль радиостанции</p>
          <p className="mt-1">Чилаут и лаунж · 68–104 BPM · ресепшн, лобби, ресторан</p>
        </div>
      </aside>
    </>
  );
}
