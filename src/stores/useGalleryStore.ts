import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SHOWCASE_SEED_IMAGES } from '@/constants/showcaseSeed';
import {
  deleteImageFromGithub,
  syncGalleryFromGithubTree,
} from '@/services/githubApi';
import type {
  GalleryImage,
  GalleryMetadataPatch,
  GithubProfile,
  ImageOrientation,
  SortField,
  SortOrder,
} from '@/types';
import { normalizeRepoPath } from '@/utils/base64';
import { getOrientation } from '@/utils/formatters';

export type SpecialFolderKey = 'ALL' | 'FAVORITES';

interface GalleryState {
  githubImages: GalleryImage[];
  demoImages: GalleryImage[];
  metadataMap: Record<string, GalleryMetadataPatch>;
  remoteFolders: string[];
  customFolders: string[];

  activeFolder: string;
  formatFilter: string;
  orientationFilter: 'ALL' | ImageOrientation;
  searchQuery: string;
  sortField: SortField;
  sortOrder: SortOrder;

  selectedIds: string[];
  inspectorImageId: string | null;
  lightboxImageId: string | null;

  isSyncing: boolean;
  lastSyncedAt: string | null;
  syncError: string | null;
  treeTruncated: boolean;

  syncFromGithub: (
    profile: GithubProfile,
    restrictToBaseDir?: boolean,
  ) => Promise<{ count: number }>;
  prependUploadedImage: (image: GalleryImage) => void;
  deleteImages: (
    ids: string[],
    activeProfile: GithubProfile | null,
  ) => Promise<{ deleted: number; failed: number }>;
  toggleFavorite: (id: string) => void;
  addTag: (id: string, tag: string) => void;
  removeTag: (id: string, tag: string) => void;
  updateNote: (id: string, note: string) => void;
  enrichImageMetadata: (id: string, patch: GalleryMetadataPatch) => void;

  setActiveFolder: (folder: string) => void;
  setFormatFilter: (ext: string) => void;
  setOrientationFilter: (orientation: 'ALL' | ImageOrientation) => void;
  setSearchQuery: (query: string) => void;
  setSortField: (field: SortField) => void;
  toggleSortOrder: () => void;

  toggleSelect: (id: string) => void;
  selectAll: (ids: string[]) => void;
  clearSelection: () => void;
  setInspectorImageId: (id: string | null) => void;
  setLightboxImageId: (id: string | null) => void;
  createCustomFolder: (folderPath: string) => void;
  resetDemoGallery: () => void;
}

export function applyMetadataOverlay(
  image: GalleryImage,
  metadataMap: Record<string, GalleryMetadataPatch>,
): GalleryImage {
  const patch = metadataMap[image.id];
  if (!patch) return image;
  return {
    ...image,
    tags: patch.tags ?? image.tags,
    favorite: patch.favorite ?? image.favorite,
    note: patch.note ?? image.note,
    dominantColors: patch.dominantColors ?? image.dominantColors,
    width: patch.width ?? image.width,
    height: patch.height ?? image.height,
    originalSize: patch.originalSize ?? image.originalSize,
    createdAt: patch.createdAt ?? image.createdAt,
    downloadUrl: patch.downloadUrl ?? image.downloadUrl,
  };
}

export function filterAndSortImages(
  rawImages: GalleryImage[],
  metadataMap: Record<string, GalleryMetadataPatch>,
  filters: {
    activeFolder: string;
    formatFilter: string;
    orientationFilter: 'ALL' | ImageOrientation;
    searchQuery: string;
    sortField: SortField;
    sortOrder: SortOrder;
  },
): GalleryImage[] {
  const query = filters.searchQuery.trim().toLowerCase();

  const merged = rawImages.map((img) => applyMetadataOverlay(img, metadataMap));

  const filtered = merged.filter((img) => {
    if (filters.activeFolder === 'FAVORITES') {
      if (!img.favorite) return false;
    } else if (filters.activeFolder !== 'ALL') {
      const target = filters.activeFolder;
      if (img.folder !== target && !img.folder.startsWith(`${target}/`)) {
        return false;
      }
    }

    if (filters.formatFilter !== 'ALL') {
      const normalizedExt = img.extension === 'jpeg' ? 'jpg' : img.extension;
      if (normalizedExt !== filters.formatFilter) return false;
    }

    if (filters.orientationFilter !== 'ALL') {
      if (getOrientation(img.width, img.height) !== filters.orientationFilter) {
        return false;
      }
    }

    if (query) {
      const haystack = [
        img.name,
        img.path,
        img.extension,
        img.note || '',
        ...img.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  const dir = filters.sortOrder === 'asc' ? 1 : -1;
  return filtered.sort((a, b) => {
    switch (filters.sortField) {
      case 'size':
        return (a.size - b.size) * dir;
      case 'name':
        return a.name.localeCompare(b.name, 'zh-CN') * dir;
      case 'dimensions': {
        const areaA = (a.width || 0) * (a.height || 0);
        const areaB = (b.width || 0) * (b.height || 0);
        return (areaA - areaB) * dir;
      }
      case 'createdAt':
      default:
        return (
          (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) *
          dir
        );
    }
  });
}

export const useGalleryStore = create<GalleryState>()(
  persist(
    (set, get) => ({
      githubImages: [],
      demoImages: SHOWCASE_SEED_IMAGES,
      metadataMap: {},
      remoteFolders: [],
      customFolders: ['wallpapers/2026', 'blog/architecture', 'ui-assets/icons', 'ui-assets/cards', 'photography/editorial'],

      activeFolder: 'ALL',
      formatFilter: 'ALL',
      orientationFilter: 'ALL',
      searchQuery: '',
      sortField: 'createdAt',
      sortOrder: 'desc',

      selectedIds: [],
      inspectorImageId: null,
      lightboxImageId: null,

      isSyncing: false,
      lastSyncedAt: null,
      syncError: null,
      treeTruncated: false,

      syncFromGithub: async (profile, restrictToBaseDir = false) => {
        set({ isSyncing: true, syncError: null });
        try {
          const result = await syncGalleryFromGithubTree(profile, {
            restrictToBaseDir,
          });
          const prevMap = new Map(
            get().githubImages.map((img) => [img.id, img]),
          );
          const mergedRemote = result.images.map((item) => {
            const existing = prevMap.get(item.id);
            return existing
              ? {
                  ...item,
                  createdAt: existing.createdAt,
                  previewUrl: existing.previewUrl,
                  width: existing.width,
                  height: existing.height,
                  dominantColors: existing.dominantColors,
                }
              : item;
          });

          set({
            githubImages: mergedRemote,
            remoteFolders: result.folders,
            treeTruncated: result.truncated,
            isSyncing: false,
            lastSyncedAt: new Date().toISOString(),
            syncError: null,
            selectedIds: [],
          });
          return { count: mergedRemote.length };
        } catch (err) {
          const message =
            err instanceof Error ? err.message : '同步 GitHub 仓库失败';
          set({ isSyncing: false, syncError: message });
          throw err;
        }
      },

      prependUploadedImage: (image) =>
        set((state) => {
          const nextMetadata: Record<string, GalleryMetadataPatch> = {
            ...state.metadataMap,
            [image.id]: {
              ...state.metadataMap[image.id],
              width: image.width,
              height: image.height,
              originalSize: image.originalSize,
              dominantColors: image.dominantColors,
              createdAt: image.createdAt,
              tags: image.tags,
              favorite: image.favorite,
            },
          };

          if (image.source === 'github') {
            const deduped = state.githubImages.filter((i) => i.id !== image.id);
            const nextFolders = image.folder
              ? Array.from(new Set([...state.remoteFolders, image.folder])).sort()
              : state.remoteFolders;
            return {
              githubImages: [image, ...deduped],
              remoteFolders: nextFolders,
              metadataMap: nextMetadata,
            };
          }

          const dedupedDemo = state.demoImages.filter((i) => i.id !== image.id);
          const nextCustomFolders = image.folder
            ? Array.from(new Set([...state.customFolders, image.folder])).sort()
            : state.customFolders;
          return {
            demoImages: [image, ...dedupedDemo],
            customFolders: nextCustomFolders,
            metadataMap: nextMetadata,
          };
        }),

      deleteImages: async (ids, activeProfile) => {
        const idSet = new Set(ids);
        const state = get();
        const allItems = [...state.githubImages, ...state.demoImages];
        const targets = allItems.filter((item) => idSet.has(item.id));

        let deleted = 0;
        let failed = 0;
        const deletedIdSet = new Set<string>();

        for (const item of targets) {
          if (item.source === 'github' && activeProfile) {
            try {
              await deleteImageFromGithub(activeProfile, {
                repoPath: item.path,
                sha: item.sha,
                filename: item.name,
              });
              deletedIdSet.add(item.id);
              deleted += 1;
            } catch {
              failed += 1;
            }
          } else {
            deletedIdSet.add(item.id);
            deleted += 1;
          }
        }

        set((curr) => ({
          githubImages: curr.githubImages.filter((i) => !deletedIdSet.has(i.id)),
          demoImages: curr.demoImages.filter((i) => !deletedIdSet.has(i.id)),
          selectedIds: curr.selectedIds.filter((id) => !deletedIdSet.has(id)),
          inspectorImageId:
            curr.inspectorImageId && deletedIdSet.has(curr.inspectorImageId)
              ? null
              : curr.inspectorImageId,
          lightboxImageId:
            curr.lightboxImageId && deletedIdSet.has(curr.lightboxImageId)
              ? null
              : curr.lightboxImageId,
        }));

        return { deleted, failed };
      },

      toggleFavorite: (id) =>
        set((state) => {
          const baseItem =
            state.githubImages.find((i) => i.id === id) ||
            state.demoImages.find((i) => i.id === id);
          const currentFav =
            state.metadataMap[id]?.favorite ?? baseItem?.favorite ?? false;
          return {
            metadataMap: {
              ...state.metadataMap,
              [id]: {
                ...state.metadataMap[id],
                favorite: !currentFav,
              },
            },
          };
        }),

      addTag: (id, rawTag) => {
        const tag = rawTag.trim();
        if (!tag) return;
        set((state) => {
          const baseItem =
            state.githubImages.find((i) => i.id === id) ||
            state.demoImages.find((i) => i.id === id);
          const existingTags =
            state.metadataMap[id]?.tags ?? baseItem?.tags ?? [];
          if (existingTags.includes(tag)) return state;
          return {
            metadataMap: {
              ...state.metadataMap,
              [id]: {
                ...state.metadataMap[id],
                tags: [...existingTags, tag],
              },
            },
          };
        });
      },

      removeTag: (id, tagToRemove) =>
        set((state) => {
          const baseItem =
            state.githubImages.find((i) => i.id === id) ||
            state.demoImages.find((i) => i.id === id);
          const existingTags =
            state.metadataMap[id]?.tags ?? baseItem?.tags ?? [];
          return {
            metadataMap: {
              ...state.metadataMap,
              [id]: {
                ...state.metadataMap[id],
                tags: existingTags.filter((t) => t !== tagToRemove),
              },
            },
          };
        }),

      updateNote: (id, note) =>
        set((state) => ({
          metadataMap: {
            ...state.metadataMap,
            [id]: {
              ...state.metadataMap[id],
              note,
            },
          },
        })),

      enrichImageMetadata: (id, patch) =>
        set((state) => ({
          metadataMap: {
            ...state.metadataMap,
            [id]: {
              ...state.metadataMap[id],
              ...patch,
            },
          },
        })),

      setActiveFolder: (activeFolder) => set({ activeFolder, selectedIds: [] }),
      setFormatFilter: (formatFilter) => set({ formatFilter, selectedIds: [] }),
      setOrientationFilter: (orientationFilter) =>
        set({ orientationFilter, selectedIds: [] }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setSortField: (sortField) => set({ sortField }),
      toggleSortOrder: () =>
        set((state) => ({
          sortOrder: state.sortOrder === 'desc' ? 'asc' : 'desc',
        })),

      toggleSelect: (id) =>
        set((state) => ({
          selectedIds: state.selectedIds.includes(id)
            ? state.selectedIds.filter((item) => item !== id)
            : [...state.selectedIds, id],
        })),

      selectAll: (ids) => set({ selectedIds: Array.from(new Set(ids)) }),
      clearSelection: () => set({ selectedIds: [] }),
      setInspectorImageId: (inspectorImageId) => set({ inspectorImageId }),
      setLightboxImageId: (lightboxImageId) => set({ lightboxImageId }),

      createCustomFolder: (folderPath) => {
        const clean = normalizeRepoPath(folderPath);
        if (!clean) return;
        set((state) => ({
          customFolders: Array.from(new Set([...state.customFolders, clean])).sort(),
          remoteFolders: Array.from(new Set([...state.remoteFolders, clean])).sort(),
          activeFolder: clean,
        }));
      },

      resetDemoGallery: () =>
        set({
          demoImages: SHOWCASE_SEED_IMAGES,
          activeFolder: 'ALL',
          selectedIds: [],
        }),
    }),
    {
      name: 'prism-picbed-gallery-v1',
      version: 2,
      migrate: (persistedState: unknown, version: number) => {
        const prev = (persistedState || {}) as {
          demoImages?: GalleryImage[];
          [k: string]: unknown;
        };
        if (version < 2) {
          const userUploadedDemo = (prev.demoImages || []).filter((img) =>
            img.id.startsWith('demo-upload-'),
          );
          return {
            ...prev,
            demoImages: [...userUploadedDemo, ...SHOWCASE_SEED_IMAGES],
          };
        }
        return prev;
      },
      partialize: (state) => ({
        demoImages: state.demoImages,
        metadataMap: state.metadataMap,
        customFolders: state.customFolders,
        sortField: state.sortField,
        sortOrder: state.sortOrder,
      }),
    },
  ),
);
