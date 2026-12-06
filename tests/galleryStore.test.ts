import { describe, expect, it } from 'vitest';
import { SHOWCASE_SEED_IMAGES } from '@/constants/showcaseSeed';
import {
  applyMetadataOverlay,
  filterAndSortImages,
} from '@/stores/useGalleryStore';

describe('gallery filtering, sorting, and metadata overlay', () => {
  it('preserves base fields when applying partial metadata patches', () => {
    const base = SHOWCASE_SEED_IMAGES[0];
    const overlaid = applyMetadataOverlay(base, {
      [base.id]: {
        favorite: false,
        tags: ['自定义标签'],
      },
    });
    expect(overlaid.favorite).toBe(false);
    expect(overlaid.tags).toEqual(['自定义标签']);
    expect(overlaid.width).toBe(base.width);
    expect(overlaid.dominantColors).toEqual(base.dominantColors);
  });

  it('filters by folder prefix, favorites, orientation, search query, and sorts by size', () => {
    const wallpapers = filterAndSortImages(
      SHOWCASE_SEED_IMAGES,
      {},
      {
        activeFolder: 'wallpapers',
        formatFilter: 'ALL',
        orientationFilter: 'landscape',
        searchQuery: '',
        sortField: 'size',
        sortOrder: 'asc',
      },
    );

    expect(wallpapers.length).toBe(2);
    expect(wallpapers[0].size).toBeLessThanOrEqual(wallpapers[1].size);

    const searched = filterAndSortImages(
      SHOWCASE_SEED_IMAGES,
      {},
      {
        activeFolder: 'ALL',
        formatFilter: 'svg',
        orientationFilter: 'ALL',
        searchQuery: '包豪斯',
        sortField: 'createdAt',
        sortOrder: 'desc',
      },
    );
    expect(searched).toHaveLength(1);
    expect(searched[0].name).toBe('bauhaus-desert-sun.svg');
  });
});
