import { useEffect, useMemo, useState } from 'react';
import type { GalleryImage } from '@/types';
import { distributeMasonryColumns } from '@/utils/masonry';
import { ImageCard } from './ImageCard';

function getResponsiveCols(width: number): number {
  if (width >= 1480) return 4;
  if (width >= 1060) return 3;
  if (width >= 620) return 2;
  return 1;
}

export function MasonryView({ images }: { images: GalleryImage[] }) {
  const [colCount, setColCount] = useState<number>(() =>
    typeof window !== 'undefined' ? getResponsiveCols(window.innerWidth) : 3,
  );

  useEffect(() => {
    const onResize = () => setColCount(getResponsiveCols(window.innerWidth));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const columns = useMemo(
    () => distributeMasonryColumns(images, colCount),
    [images, colCount],
  );

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
        gap: 18,
        alignItems: 'start',
      }}
    >
      {columns.map((colItems, idx) => (
        <div
          key={idx}
          style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}
        >
          {colItems.map((img) => (
            <ImageCard key={img.id} image={img} naturalAspect />
          ))}
        </div>
      ))}
    </div>
  );
}
