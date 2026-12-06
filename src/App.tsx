import { useEffect, useMemo, useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { ToastContainer } from '@/components/common/ToastContainer';
import { GalleryContainer } from '@/components/gallery/GalleryContainer';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { InspectorDrawer } from '@/components/preview/InspectorDrawer';
import { LightboxModal } from '@/components/preview/LightboxModal';
import { GithubConfigModal } from '@/components/settings/GithubConfigModal';
import { QuickGuideModal } from '@/components/settings/QuickGuideModal';
import { UploadWorkbench } from '@/components/upload/UploadWorkbench';
import { useClipboardUpload } from '@/hooks/useClipboardUpload';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useWindowDrop } from '@/hooks/useWindowDrop';
import { useConfigStore } from '@/stores/useConfigStore';
import {
  applyMetadataOverlay,
  filterAndSortImages,
  useGalleryStore,
} from '@/stores/useGalleryStore';
import { useUploadStore } from '@/stores/useUploadStore';

export function App() {
  const theme = useConfigStore((s) => s.theme);
  const accentColor = useConfigStore((s) => s.accentColor);
  const profiles = useConfigStore((s) => s.profiles);
  const activeProfileId = useConfigStore((s) => s.activeProfileId);
  const demoModeForced = useConfigStore((s) => s.demoModeForced);
  const restrictSyncToBaseDir = useConfigStore((s) => s.restrictSyncToBaseDir);

  const githubImages = useGalleryStore((s) => s.githubImages);
  const demoImages = useGalleryStore((s) => s.demoImages);
  const metadataMap = useGalleryStore((s) => s.metadataMap);
  const activeFolder = useGalleryStore((s) => s.activeFolder);
  const formatFilter = useGalleryStore((s) => s.formatFilter);
  const orientationFilter = useGalleryStore((s) => s.orientationFilter);
  const searchQuery = useGalleryStore((s) => s.searchQuery);
  const sortField = useGalleryStore((s) => s.sortField);
  const sortOrder = useGalleryStore((s) => s.sortOrder);
  const syncFromGithub = useGalleryStore((s) => s.syncFromGithub);

  const enqueueFiles = useUploadStore((s) => s.enqueueFiles);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const activeProfile = useMemo(() => {
    if (demoModeForced || !activeProfileId) return null;
    return profiles.find((p) => p.id === activeProfileId) || null;
  }, [profiles, activeProfileId, demoModeForced]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.accent = accentColor;
  }, [theme, accentColor]);

  // Automatically sync remote gallery when switching to a configured GitHub profile
  useEffect(() => {
    if (!activeProfile) return;
    void syncFromGithub(activeProfile, restrictSyncToBaseDir).catch(() => {
      // Error already stored in syncError
    });
  }, [activeProfile?.id, activeProfile?.branch]);

  const rawSourceImages = useMemo(() => {
    if (!activeProfile) return demoImages;
    return githubImages.filter(
      (img) =>
        img.owner === activeProfile.owner &&
        img.repo === activeProfile.repo &&
        img.branch === activeProfile.branch,
    );
  }, [activeProfile, githubImages, demoImages]);

  const visibleImages = useMemo(
    () =>
      filterAndSortImages(rawSourceImages, metadataMap, {
        activeFolder,
        formatFilter,
        orientationFilter,
        searchQuery,
        sortField,
        sortOrder,
      }),
    [
      rawSourceImages,
      metadataMap,
      activeFolder,
      formatFilter,
      orientationFilter,
      searchQuery,
      sortField,
      sortOrder,
    ],
  );

  useClipboardUpload();
  const { isWindowDragging } = useWindowDrop();
  useKeyboardShortcuts(visibleImages);

  const triggerFileDialog = () => fileInputRef.current?.click();
  const triggerFolderDialog = () => folderInputRef.current?.click();

  return (
    <div className="app-shell">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.svg,.avif,.ico"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length > 0) {
            enqueueFiles(files, activeFolder);
          }
          e.target.value = '';
        }}
      />

      <input
        ref={(el) => {
          folderInputRef.current = el;
          if (el) {
            el.setAttribute('webkitdirectory', '');
            el.setAttribute('directory', '');
          }
        }}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length > 0) {
            enqueueFiles(files, activeFolder);
          }
          e.target.value = '';
        }}
      />

      {isWindowDragging && (
        <div className="window-drop-overlay">
          <UploadCloud size={52} />
          <div style={{ fontSize: 20, fontWeight: 700 }}>
            松开鼠标即可批量导入图片或整个文件夹
          </div>
          <div style={{ fontSize: 13.5, opacity: 0.82 }}>
            自动应用格式压缩与命名规则，直传当前目标空间
          </div>
        </div>
      )}

      <Sidebar
        allSourceImages={rawSourceImages}
        onOpenSettings={() => setSettingsOpen(true)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="app-main">
        <TopBar
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenGuide={() => setGuideOpen(true)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onTriggerFileDialog={triggerFileDialog}
        />

        <main className="app-scroll-body">
          <UploadWorkbench
            onTriggerFileDialog={triggerFileDialog}
            onTriggerFolderDialog={triggerFolderDialog}
          />

          <GalleryContainer
            images={visibleImages}
            onTriggerUpload={triggerFileDialog}
          />
        </main>
      </div>

      <InspectorDrawer
        images={rawSourceImages.map((img) =>
          applyMetadataOverlay(img, metadataMap),
        )}
      />

      <LightboxModal images={visibleImages} />

      <GithubConfigModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      <QuickGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onJumpToGithubConfig={() => setSettingsOpen(true)}
      />

      <ToastContainer />
    </div>
  );
}

export default App;
