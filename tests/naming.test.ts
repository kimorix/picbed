import { describe, expect, it } from 'vitest';
import {
  appendUniqueSuffix,
  generateTargetFilename,
  resolveDirectoryTemplate,
  sanitizeBaseFilename,
} from '@/utils/naming';

describe('smart naming & folder template engine', () => {
  const fixedDate = new Date(2026, 11, 7, 9, 5, 3, 42); // 2026-12-07 09:05:03.042

  it('resolves {year}, {month}, {day} placeholders with base directory', () => {
    expect(
      resolveDirectoryTemplate('uploads', '{year}/{month}/{day}', fixedDate),
    ).toBe('uploads/2026/12/07');
    expect(resolveDirectoryTemplate('', '{year}/{month}', fixedDate)).toBe(
      '2026/12',
    );
  });

  it('sanitizes unsafe filename characters', () => {
    expect(sanitizeBaseFilename('  My Screenshot: 2026? #1  ')).toBe(
      'My-Screenshot-2026-1',
    );
  });

  it('generates expected filenames across all naming strategies', () => {
    expect(
      generateTargetFilename(
        'hero image.png',
        'timestamp_orig',
        'webp',
        'blog',
        fixedDate,
      ),
    ).toBe('blog-20261207-090503-hero-image.webp');

    expect(
      generateTargetFilename('logo.svg', 'original', 'svg', '', fixedDate),
    ).toBe('logo.svg');

    const hashed = generateTargetFilename(
      'photo.jpg',
      'date_hash',
      'webp',
      '',
      fixedDate,
    );
    expect(hashed).toMatch(/^20261207-[0-9a-f]{8}\.webp$/);

    const uuidName = generateTargetFilename(
      'photo.jpg',
      'uuid',
      'png',
      '',
      fixedDate,
    );
    expect(uuidName).toMatch(/\.png$/);
    expect(uuidName.length).toBeGreaterThan(20);
  });

  it('appends conflict-free suffix before file extension', () => {
    expect(appendUniqueSuffix('images/2026/banner.webp', 'a1b2c')).toBe(
      'images/2026/banner-a1b2c.webp',
    );
  });
});
