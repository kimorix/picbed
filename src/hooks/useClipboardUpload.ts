import { useEffect } from 'react';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useUploadStore } from '@/stores/useUploadStore';

export function useClipboardUpload(): void {
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;

      const pastedFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const ext = file.type.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
            const namedFile =
              file.name && file.name !== 'image.png'
                ? file
                : new File([file], `clipboard-${Date.now()}.${ext}`, {
                    type: file.type,
                  });
            pastedFiles.push(namedFile);
          }
        }
      }

      if (pastedFiles.length > 0) {
        event.preventDefault();
        const activeFolder = useGalleryStore.getState().activeFolder;
        useUploadStore.getState().enqueueFiles(pastedFiles, activeFolder);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);
}
