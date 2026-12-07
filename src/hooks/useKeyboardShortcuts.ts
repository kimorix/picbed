import { useEffect } from 'react';
import type { GalleryImage } from '@/types';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';

export function useKeyboardShortcuts(visibleImages: GalleryImage[]): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      const state = useGalleryStore.getState();

      if (e.key === 'Escape') {
        if (state.lightboxImageId) {
          state.setLightboxImageId(null);
          return;
        }
        if (state.inspectorImageId) {
          state.setInspectorImageId(null);
          return;
        }
        if (state.selectedIds.length > 0) {
          state.clearSelection();
          return;
        }
      }

      if (state.lightboxImageId && visibleImages.length > 0) {
        const idx = visibleImages.findIndex(
          (img) => img.id === state.lightboxImageId,
        );
        if (idx !== -1) {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            const next = visibleImages[(idx + 1) % visibleImages.length];
            state.setLightboxImageId(next.id);
            return;
          }
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            const prev =
              visibleImages[
                (idx - 1 + visibleImages.length) % visibleImages.length
              ];
            state.setLightboxImageId(prev.id);
            return;
          }
        }
      }

      if (!isEditing && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        useConfigStore.getState().toggleSidebarCollapsed();
        return;
      }

      if (!isEditing && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
        if (visibleImages.length > 0) {
          e.preventDefault();
          state.selectAll(visibleImages.map((img) => img.id));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visibleImages]);
}
