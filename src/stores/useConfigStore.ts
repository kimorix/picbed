import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AccentColorId,
  BackdropStyle,
  CdnProviderId,
  GithubProfile,
  LinkFormat,
  ThemeMode,
  UploadPipelineSettings,
  ViewMode,
} from '@/types';

export const DEFAULT_PIPELINE_SETTINGS: UploadPipelineSettings = {
  targetSubDir: '{year}/{month}',
  namingRule: 'timestamp_orig',
  customPrefix: '',
  outputFormat: 'webp',
  quality: 0.86,
  maxDimension: 2560,
  autoUploadOnSelect: true,
  autoCopyAfterUpload: true,
  watermarkEnabled: false,
  watermarkText: '@PrismHub',
  watermarkPosition: 'bottom-right',
  watermarkOpacity: 0.72,
};

interface ConfigState {
  profiles: GithubProfile[];
  activeProfileId: string | null;
  demoModeForced: boolean;
  cdnProvider: CdnProviderId;
  customCdnTemplate: string;
  preferredLinkFormat: LinkFormat;
  viewMode: ViewMode;
  backdropStyle: BackdropStyle;
  theme: ThemeMode;
  accentColor: AccentColorId;
  sidebarCollapsed: boolean;
  restrictSyncToBaseDir: boolean;
  pipeline: UploadPipelineSettings;

  getActiveProfile: () => GithubProfile | null;
  upsertProfile: (profile: GithubProfile, makeActive?: boolean) => void;
  removeProfile: (id: string) => void;
  setActiveProfile: (id: string | null) => void;
  setDemoModeForced: (forced: boolean) => void;
  setCdnProvider: (provider: CdnProviderId) => void;
  setCustomCdnTemplate: (template: string) => void;
  setPreferredLinkFormat: (format: LinkFormat) => void;
  setViewMode: (mode: ViewMode) => void;
  setBackdropStyle: (style: BackdropStyle) => void;
  setTheme: (theme: ThemeMode) => void;
  setAccentColor: (accent: AccentColorId) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setRestrictSyncToBaseDir: (restrict: boolean) => void;
  updatePipeline: (patch: Partial<UploadPipelineSettings>) => void;
}

export const useConfigStore = create<ConfigState>()(
  persist(
    (set, get) => ({
      profiles: [],
      activeProfileId: null,
      demoModeForced: false,
      cdnProvider: 'jsdelivr',
      customCdnTemplate: 'https://img.example.com/{path}',
      preferredLinkFormat: 'url',
      viewMode: 'masonry',
      backdropStyle: 'checkerboard',
      theme: 'alabaster',
      accentColor: 'monochrome',
      sidebarCollapsed: false,
      restrictSyncToBaseDir: false,
      pipeline: DEFAULT_PIPELINE_SETTINGS,

      getActiveProfile: () => {
        const { profiles, activeProfileId, demoModeForced } = get();
        if (demoModeForced || !activeProfileId) return null;
        return profiles.find((p) => p.id === activeProfileId) || null;
      },

      upsertProfile: (profile, makeActive = true) =>
        set((state) => {
          const exists = state.profiles.some((p) => p.id === profile.id);
          const nextProfiles = exists
            ? state.profiles.map((p) => (p.id === profile.id ? profile : p))
            : [...state.profiles, profile];
          return {
            profiles: nextProfiles,
            activeProfileId: makeActive ? profile.id : state.activeProfileId,
            demoModeForced: makeActive ? false : state.demoModeForced,
          };
        }),

      removeProfile: (id) =>
        set((state) => {
          const nextProfiles = state.profiles.filter((p) => p.id !== id);
          const nextActive =
            state.activeProfileId === id
              ? nextProfiles[0]?.id || null
              : state.activeProfileId;
          return {
            profiles: nextProfiles,
            activeProfileId: nextActive,
          };
        }),

      setActiveProfile: (id) =>
        set({
          activeProfileId: id,
          demoModeForced: id === null,
        }),

      setDemoModeForced: (forced) => set({ demoModeForced: forced }),
      setCdnProvider: (cdnProvider) => set({ cdnProvider }),
      setCustomCdnTemplate: (customCdnTemplate) => set({ customCdnTemplate }),
      setPreferredLinkFormat: (preferredLinkFormat) => set({ preferredLinkFormat }),
      setViewMode: (viewMode) => set({ viewMode }),
      setBackdropStyle: (backdropStyle) => set({ backdropStyle }),
      setTheme: (theme) => set({ theme }),
      setAccentColor: (accentColor) => set({ accentColor }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebarCollapsed: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setRestrictSyncToBaseDir: (restrictSyncToBaseDir) =>
        set({ restrictSyncToBaseDir }),
      updatePipeline: (patch) =>
        set((state) => ({
          pipeline: { ...state.pipeline, ...patch },
        })),
    }),
    {
      name: 'prism-picbed-config-v1',
      version: 3,
      migrate: (persistedState: unknown, version: number) => {
        const prev = (persistedState || {}) as Record<string, unknown>;
        const next = { ...prev };
        if (version < 2) {
          next.theme = 'alabaster';
          next.accentColor = 'monochrome';
        }
        if (version < 3) {
          next.preferredLinkFormat = 'url';
        }
        return next;
      },
    },
  ),
);
