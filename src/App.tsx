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
  deleteAudioBlobFromDb,
  loadAllAudioBlobsFromDb,
  saveAudioBlobToDb,
} from './utils/audioStore';
import {
  loadProductionMap,
  loadQcState,
  loadSavedPrompts,
  loadSavedTracks,
  saveProductionMapToStorage,
  savePromptsToStorage,
  saveQcStateToStorage,
  saveTracksToStorage,
} from './utils/storage';
import type {
  ActiveSection,
  AttachedAudioEntry,
  CatalogOptions,
  DaypartId,
  HotelZone,
  PromptConfig,
  SavedPromptItem,
  TrackBlueprint,
  TrackProductionRecord,
  TrackStatus,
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

function createEmptyRecord(): TrackProductionRecord {
  return {
    status: 'pending',
    note: '',
    qcChecks: {},
    updatedAt: new Date().toISOString(),
  };
}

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
  const [productionMap, setProductionMap] = useState<Record<string, TrackProductionRecord>>(() =>
    loadProductionMap()
  );
  const [audioMap, setAudioMap] = useState<Record<string, AttachedAudioEntry>>({});

  useEffect(() => {
    let active = true;
    loadAllAudioBlobsFromDb().then((loaded) => {
      if (active && Object.keys(loaded).length > 0) {
        setAudioMap(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    savePromptsToStorage(savedPrompts);
  }, [savedPrompts]);

  useEffect(() => {
    saveTracksToStorage(savedTracks);
  }, [savedTracks]);

  useEffect(() => {
    saveQcStateToStorage(qcState);
  }, [qcState]);

  useEffect(() => {
    saveProductionMapToStorage(productionMap);
  }, [productionMap]);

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

  const handleUpdateTrack = (id: string, patch: Partial<TrackBlueprint>) => {
    setSavedTracks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...patch } : t))
    );
  };

  const handleToggleQc = (id: string) => {
    setQcState((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleResetQc = () => {
    setQcState({});
  };

  const handleUpdateTrackStatus = (code: string, status: TrackStatus) => {
    setProductionMap((prev) => {
      const existing = prev[code] ?? createEmptyRecord();
      return {
        ...prev,
        [code]: {
          ...existing,
          status,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleUpdateTrackNote = (code: string, note: string) => {
    setProductionMap((prev) => {
      const existing = prev[code] ?? createEmptyRecord();
      return {
        ...prev,
        [code]: {
          ...existing,
          note,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleToggleTrackQc = (code: string, qcId: string) => {
    setProductionMap((prev) => {
      const existing = prev[code] ?? createEmptyRecord();
      return {
        ...prev,
        [code]: {
          ...existing,
          qcChecks: {
            ...existing.qcChecks,
            [qcId]: !existing.qcChecks[qcId],
          },
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleAttachAudio = (track: TrackBlueprint, file: File) => {
    const objectUrl = URL.createObjectURL(file);
    const entry: AttachedAudioEntry = {
      code: track.code,
      fileName: file.name,
      mimeType: file.type || 'audio/mpeg',
      size: file.size,
      objectUrl,
      blob: file,
    };

    setAudioMap((prev) => {
      const old = prev[track.code];
      if (old?.objectUrl) {
        URL.revokeObjectURL(old.objectUrl);
      }
      return { ...prev, [track.code]: entry };
    });

    void saveAudioBlobToDb(entry);

    setProductionMap((prev) => {
      const existing = prev[track.code] ?? createEmptyRecord();
      return {
        ...prev,
        [track.code]: {
          ...existing,
          status: existing.status === 'pending' ? 'generated' : existing.status,
          attachedFileName: file.name,
          attachedFileSize: file.size,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleAttachBatchFiles = (items: Array<{ track: TrackBlueprint; file: File }>) => {
    for (const { track, file } of items) {
      handleAttachAudio(track, file);
    }
  };

  const handleRemoveAudio = (code: string) => {
    setAudioMap((prev) => {
      const old = prev[code];
      if (old?.objectUrl) {
        URL.revokeObjectURL(old.objectUrl);
      }
      const next = { ...prev };
      delete next[code];
      return next;
    });

    void deleteAudioBlobFromDb(code);

    setProductionMap((prev) => {
      const existing = prev[code];
      if (!existing) return prev;
      return {
        ...prev,
        [code]: {
          ...existing,
          attachedFileName: undefined,
          attachedFileSize: undefined,
          attachedDurationSec: undefined,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleUpdateAudioDuration = (code: string, durationSec: number) => {
    setProductionMap((prev) => {
      const existing = prev[code] ?? createEmptyRecord();
      if (existing.attachedDurationSec === durationSec) return prev;
      return {
        ...prev,
        [code]: {
          ...existing,
          attachedDurationSec: durationSec,
        },
      };
    });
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
              productionMap={productionMap}
              audioMap={audioMap}
              onUpdateStatus={handleUpdateTrackStatus}
              onUpdateNote={handleUpdateTrackNote}
              onToggleTrackQc={handleToggleTrackQc}
              onAttachAudio={handleAttachAudio}
              onAttachBatchFiles={handleAttachBatchFiles}
              onRemoveAudio={handleRemoveAudio}
              onUpdateAudioDuration={handleUpdateAudioDuration}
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
              productionMap={productionMap}
              onLoadPromptIntoArchitect={handleLoadPromptIntoArchitect}
              onDeletePrompt={handleDeletePrompt}
              onRemoveTrack={handleRemoveTrack}
              onUpdateTrack={handleUpdateTrack}
              onNavigateArchitect={() => handleSelectSection('architect')}
              onNavigateBatch={() => handleSelectSection('batch')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
