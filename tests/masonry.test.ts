import { describe, expect, it } from 'vitest';
import { formatMarkdownGridTable } from '@/utils/linkBuilder';
import { distributeMasonryColumns, estimateAspectHeight } from '@/utils/masonry';

describe('balanced shortest-column masonry & markdown grid table', () => {
  it('places items left-to-right across empty columns first, then into shortest column', () => {
    const items = [
      { id: '1', width: 1000, height: 2000 }, // tall portrait (col 0)
      { id: '2', width: 1920, height: 1080 }, // landscape (col 1)
      { id: '3', width: 1920, height: 1080 }, // landscape (col 2)
      { id: '4', width: 1000, height: 1000 }, // should go to col 1 (shortest!), NOT col 0
    ];

    const cols = distributeMasonryColumns(items, 3);
    expect(cols).toHaveLength(3);
    expect(cols[0].map((i) => i.id)).toEqual(['1']);
    expect(cols[1].map((i) => i.id)).toEqual(['2', '4']);
    expect(cols[2].map((i) => i.id)).toEqual(['3']);
  });

  it('clamps extreme aspect ratios safely', () => {
    expect(estimateAspectHeight({ width: 100, height: 10000 })).toBe(2.4);
    expect(estimateAspectHeight({ width: 10000, height: 100 })).toBe(0.35);
    expect(estimateAspectHeight({})).toBe(0.72);
  });

  it('generates valid GitHub Flavored Markdown side-by-side image tables', () => {
    const md = formatMarkdownGridTable(
      [
        {
          name: 'left.webp',
          owner: 'u',
          repo: 'r',
          branch: 'main',
          path: 'left.webp',
        },
        {
          name: 'right.webp',
          owner: 'u',
          repo: 'r',
          branch: 'main',
          path: 'right.webp',
        },
      ],
      'jsdelivr',
      undefined,
      2,
    );

    const lines = md.split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('| 图 1 | 图 2 |');
    expect(lines[1]).toBe('| :---: | :---: |');
    expect(lines[2]).toContain('![left]');
    expect(lines[2]).toContain('![right]');
  });
});
