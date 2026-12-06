import type { GalleryImage } from '@/types';

export function estimateAspectHeight(image: Pick<GalleryImage, 'width' | 'height'>): number {
  if (!image.width || !image.height || image.width <= 0 || image.height <= 0) {
    return 0.72; // fallback ~4:3 aspect ratio
  }
  const ratio = image.height / image.width;
  // Clamp extreme aspect ratios so a single ultra-long screenshot doesn't starve other columns
  return Math.max(0.35, Math.min(2.4, ratio));
}

export function distributeMasonryColumns<T extends Pick<GalleryImage, 'width' | 'height'>>(
  items: T[],
  columnCount: number,
): T[][] {
  const safeCount = Math.max(1, Math.floor(columnCount));
  const columns: T[][] = Array.from({ length: safeCount }, () => []);
  const heights = new Array<number>(safeCount).fill(0);

  for (const item of items) {
    let shortestIdx = 0;
    for (let i = 1; i < safeCount; i++) {
      if (heights[i] < heights[shortestIdx]) {
        shortestIdx = i;
      }
    }
    columns[shortestIdx].push(item);
    // Add estimated image aspect height + fixed footer height weight (0.24)
    heights[shortestIdx] += estimateAspectHeight(item) + 0.24;
  }

  return columns;
}
