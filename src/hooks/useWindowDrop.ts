import { useEffect, useState } from 'react';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useUploadStore } from '@/stores/useUploadStore';

async function readEntryRecursively(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) {
    return new Promise((resolve) => {
      (entry as FileSystemFileEntry).file(
        (file) => resolve([file]),
        () => resolve([]),
      );
    });
  }

  if (entry.isDirectory) {
    const dirReader = (entry as FileSystemDirectoryEntry).createReader();
    const allEntries: FileSystemEntry[] = [];

    const readBatch = (): Promise<FileSystemEntry[]> =>
      new Promise((resolve) => {
        dirReader.readEntries(
          (batch) => resolve(batch),
          () => resolve([]),
        );
      });

    while (true) {
      const batch = await readBatch();
      if (batch.length === 0) break;
      allEntries.push(...batch);
    }

    const nested = await Promise.all(allEntries.map(readEntryRecursively));
    return nested.flat();
  }

  return [];
}

export async function extractFilesFromDataTransfer(
  dataTransfer: DataTransfer,
): Promise<File[]> {
  const items = dataTransfer.items;
  if (items && items.length > 0) {
    const entries: FileSystemEntry[] = [];
    for (let i = 0; i < items.length; i++) {
      const webkitEntry = items[i].webkitGetAsEntry?.();
      if (webkitEntry) {
        entries.push(webkitEntry);
      }
    }
    if (entries.length > 0) {
      const extracted = await Promise.all(entries.map(readEntryRecursively));
      return extracted.flat();
    }
  }
  return Array.from(dataTransfer.files || []);
}

export function useWindowDrop(): { isWindowDragging: boolean } {
  const [isWindowDragging, setIsWindowDragging] = useState(false);

  useEffect(() => {
    let dragDepth = 0;

    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      dragDepth += 1;
      setIsWindowDragging(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) {
        setIsWindowDragging(false);
      }
    };

    const onDrop = async (e: DragEvent) => {
      e.preventDefault();
      dragDepth = 0;
      setIsWindowDragging(false);
      if (!e.dataTransfer) return;

      const files = await extractFilesFromDataTransfer(e.dataTransfer);
      if (files.length > 0) {
        const activeFolder = useGalleryStore.getState().activeFolder;
        useUploadStore.getState().enqueueFiles(files, activeFolder);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);

    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  return { isWindowDragging };
}
