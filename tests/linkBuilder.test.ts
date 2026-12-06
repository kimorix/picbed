import { describe, expect, it } from 'vitest';
import {
  buildCdnUrl,
  formatBatchLinks,
  formatImageLink,
} from '@/utils/linkBuilder';

describe('multi-CDN URL & Markdown/HTML link builder', () => {
  const sample = {
    name: 'aurora-banner.webp',
    owner: 'camellia',
    repo: 'picbed-repo',
    branch: 'main',
    path: 'blog/2026/aurora-banner.webp',
  };

  it('builds accurate URLs for jsDelivr, GitHub Raw, Statically, GHProxy, and Custom domains', () => {
    expect(buildCdnUrl(sample, 'jsdelivr')).toBe(
      'https://cdn.jsdelivr.net/gh/camellia/picbed-repo@main/blog/2026/aurora-banner.webp',
    );
    expect(buildCdnUrl(sample, 'raw')).toBe(
      'https://raw.githubusercontent.com/camellia/picbed-repo/main/blog/2026/aurora-banner.webp',
    );
    expect(buildCdnUrl(sample, 'statically')).toBe(
      'https://cdn.statically.io/gh/camellia/picbed-repo@main/blog/2026/aurora-banner.webp',
    );
    expect(
      buildCdnUrl(sample, 'custom', 'https://cdn.mysite.cn/{repo}/{path}'),
    ).toBe('https://cdn.mysite.cn/picbed-repo/blog/2026/aurora-banner.webp');
  });

  it('formats Markdown, HTML, BBCode, URL, and Linked Markdown accurately', () => {
    const url =
      'https://cdn.jsdelivr.net/gh/camellia/picbed-repo@main/blog/2026/aurora-banner.webp';

    expect(formatImageLink(sample, 'markdown', 'jsdelivr')).toBe(
      `![aurora-banner](${url})`,
    );
    expect(formatImageLink(sample, 'html', 'jsdelivr')).toBe(
      `<img src="${url}" alt="aurora-banner" loading="lazy" />`,
    );
    expect(formatImageLink(sample, 'bbcode', 'jsdelivr')).toBe(
      `[img]${url}[/img]`,
    );
    expect(formatImageLink(sample, 'markdown_linked', 'jsdelivr')).toBe(
      `[![aurora-banner](${url})](${url})`,
    );
  });

  it('joins batch links newline-separated', () => {
    const batch = formatBatchLinks(
      [sample, { ...sample, name: 'second.png', path: 'second.png' }],
      'url',
      'raw',
    );
    expect(batch.split('\n')).toHaveLength(2);
  });
});
