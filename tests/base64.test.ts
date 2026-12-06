import { describe, expect, it } from 'vitest';
import {
  arrayBufferToBase64,
  encodeGithubPath,
  normalizeRepoPath,
} from '@/utils/base64';

describe('base64 and path utilities', () => {
  it('encodes large binary buffers exceeding 64KB chunk boundaries without stack overflow', () => {
    const length = 90_000;
    const bytes = new Uint8Array(length);
    for (let i = 0; i < length; i++) {
      bytes[i] = i % 256;
    }

    const encoded = arrayBufferToBase64(bytes.buffer);
    const decodedBinary = atob(encoded);
    expect(decodedBinary.length).toBe(length);
    expect(decodedBinary.charCodeAt(0)).toBe(0);
    expect(decodedBinary.charCodeAt(255)).toBe(255);
    expect(decodedBinary.charCodeAt(89_999)).toBe(89_999 % 256);
  });

  it('normalizes repository paths cleanly across slashes and empty segments', () => {
    expect(normalizeRepoPath('/images/', '//2026\\12/', 'banner.webp/')).toBe(
      'images/2026/12/banner.webp',
    );
    expect(normalizeRepoPath('', undefined, null)).toBe('');
  });

  it('encodes UTF-8 Chinese characters and spaces per path segment while keeping slashes', () => {
    const encoded = encodeGithubPath('壁纸精选/2026/春 日 海报.webp');
    expect(encoded).toBe(
      `${encodeURIComponent('壁纸精选')}/2026/${encodeURIComponent('春 日 海报.webp')}`,
    );
  });
});
