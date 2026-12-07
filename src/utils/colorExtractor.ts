function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function colorDistance(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

export async function inspectImagePaletteAndSize(
  src: string,
  maxColors = 5,
): Promise<{ width: number; height: number; dominantColors: string[] }> {
  if (
    typeof Image === 'undefined' ||
    typeof document === 'undefined' ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))
  ) {
    return { width: 0, height: 0, dominantColors: [] };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: {
      width: number;
      height: number;
      dominantColors: string[];
    }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };

    const timer = setTimeout(() => {
      finish({ width: 0, height: 0, dominantColors: [] });
    }, 1500);

    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      const width = img.naturalWidth || img.width || 0;
      const height = img.naturalHeight || img.height || 0;

      try {
        const sampleSize = 48;
        const canvas = document.createElement('canvas');
        canvas.width = sampleSize;
        canvas.height = sampleSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish({ width: width, height: height, dominantColors: [] });
          return;
        }

        ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
        const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

        const buckets = new Map<
          string,
          { count: number; sumR: number; sumG: number; sumB: number }
        >();

        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 80) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
          const existing = buckets.get(key);
          if (existing) {
            existing.count += 1;
            existing.sumR += r;
            existing.sumG += g;
            existing.sumB += b;
          } else {
            buckets.set(key, { count: 1, sumR: r, sumG: g, sumB: b });
          }
        }

        const sorted = Array.from(buckets.values())
          .sort((a, b) => b.count - a.count)
          .map(
            (b): [number, number, number] => [
              b.sumR / b.count,
              b.sumG / b.count,
              b.sumB / b.count,
            ],
          );

        const chosen: Array<[number, number, number]> = [];
        for (const candidate of sorted) {
          if (chosen.length >= maxColors) break;
          if (chosen.every((prev) => colorDistance(prev, candidate) > 42)) {
            chosen.push(candidate);
          }
        }

        for (const candidate of sorted) {
          if (chosen.length >= maxColors) break;
          if (!chosen.includes(candidate)) {
            chosen.push(candidate);
          }
        }

        finish({
          width,
          height,
          dominantColors: chosen.map(([r, g, b]) => rgbToHex(r, g, b)),
        });
      } catch {
        finish({ width, height, dominantColors: [] });
      }
    };

    img.onerror = () => {
      finish({ width: 0, height: 0, dominantColors: [] });
    };

    img.src = src;
  });
}
