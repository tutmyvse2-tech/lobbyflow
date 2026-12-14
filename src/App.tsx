import { useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { PromptArchitectView } from './components/PromptArchitectView';
import { BatchCatalogView } from './components/BatchCatalogView';
import { CompareView } from './components/CompareView';
import { PlaybookView } from './components/PlaybookView';
import { LibraryView } from './components/LibraryView';
import { generateBatchCatalog } from './utils/promptEngine';
import {
  loadQcState,
  loadSavedPrompts,
  loadSavedTracks,
  savePromptsToStorage,
  saveQcStateToStorage,
  saveTracksToStorage,
} from './utils/storage';
import type {
  ActiveSection,
  CatalogOptions,
  DaypartId,
  HotelZone,
  PromptConfig,
  SavedPromptItem,
  TrackBlueprint,
} from './types/music';

const SECTION_TITLES: Record<ActiveSection, string> = {
  architect: 'Промпт-архитектор',
  batch: 'Генератор каталога',
  compare: 'До и после',
  playbook: 'Сетка и улучшения',
  library: 'Библиотека',
};

const INITIAL_PROMPT_CONFIG: PromptConfig = {
  variantId: 'master',
  language: 'ru',
  vocalPolicy: 'instrumental',
  batchSize: 25,
  structureProfile: 'seamless_radio',
  avoidTransients: true,
  protectSpeechBand: true,
  brandNote: '',
};

const INITIAL_CATALOG_OPTIONS: CatalogOptions = {
  count: 100,
  zoneFilter: 'all',
  daypartFilter: 'all',
  vocalPercent: 10,
  seed: 2026,
};

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('architect');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [promptConfig, setPromptConfig] = useState<PromptConfig>(INITIAL_PROMPT_CONFIG);
  const [catalogOptions, setCatalogOptions] = useState<CatalogOptions>(INITIAL_CATALOG_OPTIONS);
  const [catalogTracks, setCatalogTracks] = useState<TrackBlueprint[]>(() =>
    generateBatchCatalog(INITIAL_CATALOG_OPTIONS)
  );

  const [savedPrompts, setSavedPrompts] = useState<SavedPromptItem[]>(() =>
    loadSavedPrompts()
  );
  const [savedTracks, setSavedTracks] = useState<TrackBlueprint[]>(() =>
    loadSavedTracks()
  );
  const [qcState, setQcState] = useState<Record<string, boolean>>(() =>
    loadQcState()
  );

  useEffect(() => {
    savePromptsToStorage(savedPrompts);
  }, [savedPrompts]);

  useEffect(() => {
    saveTracksToStorage(savedTracks);
  }, [savedTracks]);

  useEffect(() => {
    saveQcStateToStorage(qcState);
  }, [qcState]);

  const savedTrackIds = useMemo(
    () => new Set(savedTracks.map((t) => t.id)),
    [savedTracks]
  );

  const handleRegenerateCatalog = (nextOptions: CatalogOptions) => {
    setCatalogTracks(generateBatchCatalog(nextOptions));
  };

  const handleSavePrompt = (title: string, content: string) => {
    const newItem: SavedPromptItem = {
      id: `pr-${Date.now()}`,
      title,
      variantId: promptConfig.variantId,
      language: promptConfig.language,
      content,
      createdAt: new Date().toLocaleDateString('ru-RU'),
      config: { ...promptConfig },
    };
    setSavedPrompts((prev) => [newItem, ...prev]);
  };

  const handleDeletePrompt = (id: string) => {
    setSavedPrompts((prev) => prev.filter((item) => item.id !== id));
  };

  const handleLoadPromptIntoArchitect = (item: SavedPromptItem) => {
    setPromptConfig({ ...item.config });
    setActiveSection('architect');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSaveTrack = (track: TrackBlueprint) => {
    setSavedTracks((prev) => {
      const exists = prev.some((t) => t.id === track.id);
      return exists ? prev.filter((t) => t.id !== track.id) : [track, ...prev];
    });
  };

  const handleRemoveTrack = (id: string) => {
    setSavedTracks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleToggleQc = (id: string) => {
    setQcState((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleResetQc = () => {
    setQcState({});
  };

  const handleOpenBatchWithCount = (count: number) => {
    const next = { ...catalogOptions, count, zoneFilter: 'all' as const, daypartFilter: 'all' as const };
    setCatalogOptions(next);
    setCatalogTracks(generateBatchCatalog(next));
    setActiveSection('batch');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyZoneToBatch = (zone: HotelZone) => {
    const next: CatalogOptions = {
      ...catalogOptions,
      zoneFilter: zone,
      daypartFilter: 'all',
      count: 100,
    };
    setCatalogOptions(next);
    setCatalogTracks(generateBatchCatalog(next));
    setActiveSection('batch');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyDaypartToBatch = (daypart: DaypartId) => {
    const next: CatalogOptions = {
      ...catalogOptions,
      daypartFilter: daypart,
      zoneFilter: 'all',
      count: 100,
    };
    setCatalogOptions(next);
    setCatalogTracks(generateBatchCatalog(next));
    setActiveSection('batch');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSection = (section: ActiveSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen bg-[#F7F7F5] text-[#18191B]">
      <Sidebar
        activeSection={activeSection}
        onSelect={handleSelectSection}
        savedCount={savedPrompts.length + savedTracks.length}
        catalogCount={catalogTracks.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E2DC] bg-[#F7F7F5]/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-2 text-[#4B4E53] hover:bg-[#EAEAE4] hover:text-[#18191B] lg:hidden cursor-pointer"
              aria-label="Открыть меню навигации"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-[14px] whitespace-nowrap">
              <span className="hidden text-[#6B6E73] sm:inline">LobbyFlow</span>
              <span className="hidden text-[#B4B6B8] sm:inline" aria-hidden="true">/</span>
              <span className="truncate font-semibold text-[#18191B]">
                {SECTION_TITLES[activeSection]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              handleSelectSection(activeSection === 'batch' ? 'architect' : 'batch')
            }
            className="rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#18191B] transition-colors hover:bg-[#F0F0EC] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeSection === 'batch' ? 'Открыть промпт' : 'Каталог треков'}
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeSection === 'architect' && (
            <PromptArchitectView
              config={promptConfig}
              onChangeConfig={setPromptConfig}
              onSavePrompt={handleSavePrompt}
              onOpenBatchGenerator={() => handleOpenBatchWithCount(300)}
            />
          )}

          {activeSection === 'batch' && (
            <BatchCatalogView
              options={catalogOptions}
              tracks={catalogTracks}
              onChangeOptions={setCatalogOptions}
              onRegenerate={handleRegenerateCatalog}
              savedTrackIds={savedTrackIds}
              onToggleSaveTrack={handleToggleSaveTrack}
            />
          )}

          {activeSection === 'compare' && (
            <CompareView
              config={promptConfig}
              onApplyZoneToBatch={handleApplyZoneToBatch}
            />
          )}

          {activeSection === 'playbook' && (
            <PlaybookView
              qcState={qcState}
              onToggleQc={handleToggleQc}
              onResetQc={handleResetQc}
              onApplyDaypartToBatch={handleApplyDaypartToBatch}
            />
          )}

          {activeSection === 'library' && (
            <LibraryView
              savedPrompts={savedPrompts}
              savedTracks={savedTracks}
              onLoadPromptIntoArchitect={handleLoadPromptIntoArchitect}
              onDeletePrompt={handleDeletePrompt}
              onRemoveTrack={handleRemoveTrack}
              onNavigateArchitect={() => handleSelectSection('architect')}
              onNavigateBatch={() => handleSelectSection('batch')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
