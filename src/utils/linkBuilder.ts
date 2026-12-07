import { CDN_PRESETS } from '@/constants/cdnPresets';
import type { CdnProviderId, GalleryImage, LinkFormat } from '@/types';
import { encodeGithubPath } from './base64';
import { stripExtension } from './formatters';

export type LinkableImage = Pick<
  GalleryImage,
  'name' | 'owner' | 'repo' | 'branch' | 'path'
> & {
  downloadUrl?: string;
  isPrivateRepo?: boolean;
};

export function buildCdnUrl(
  image: LinkableImage,
  cdnId: CdnProviderId,
  customTemplate?: string,
): string {
  // Private GitHub repos cannot be accessed via public jsDelivr/Raw without a token;
  // use GitHub's signed temporary download_url (?token=...) when available so browsers can open it directly.
  if (image.isPrivateRepo && image.downloadUrl) {
    return image.downloadUrl;
  }

  const preset = CDN_PRESETS.find((item) => item.id === cdnId) || CDN_PRESETS[0];
  const rawTemplate =
    cdnId === 'custom' && customTemplate?.trim()
      ? customTemplate.trim()
      : preset.template;

  const encodedPath = encodeGithubPath(image.path);
  return rawTemplate
    .replace(/\{owner\}/g, encodeURIComponent(image.owner || 'owner'))
    .replace(/\{repo\}/g, encodeURIComponent(image.repo || 'repo'))
    .replace(/\{branch\}/g, encodeURIComponent(image.branch || 'main'))
    .replace(/\{path\}/g, encodedPath);
}

export function formatImageLink(
  image: LinkableImage,
  format: LinkFormat,
  cdnId: CdnProviderId,
  customTemplate?: string,
): string {
  const url = buildCdnUrl(image, cdnId, customTemplate);
  const alt = stripExtension(image.name) || image.name;

  switch (format) {
    case 'markdown':
      return `![${alt}](${url})`;
    case 'url':
      return url;
    case 'html':
      return `<img src="${url}" alt="${alt.replace(/"/g, '&quot;')}" loading="lazy" />`;
    case 'bbcode':
      return `[img]${url}[/img]`;
    case 'markdown_linked':
      return `[![${alt}](${url})](${url})`;
    default:
      return url;
  }
}

export function formatBatchLinks(
  images: LinkableImage[],
  format: LinkFormat,
  cdnId: CdnProviderId,
  customTemplate?: string,
): string {
  return images
    .map((img) => formatImageLink(img, format, cdnId, customTemplate))
    .join('\n');
}

export function formatMarkdownGridTable(
  images: LinkableImage[],
  cdnId: CdnProviderId,
  customTemplate?: string,
  columns = 2,
): string {
  if (images.length === 0) return '';
  const cols = Math.max(1, Math.min(4, Math.min(columns, images.length)));
  const header = `| ${Array.from({ length: cols }, (_, i) => `图 ${i + 1}`).join(' | ')} |`;
  const divider = `| ${Array.from({ length: cols }, () => ':---:').join(' | ')} |`;
  const rows: string[] = [header, divider];

  for (let i = 0; i < images.length; i += cols) {
    const slice = images.slice(i, i + cols);
    const cells = Array.from({ length: cols }, (_, idx) => {
      const item = slice[idx];
      return item ? formatImageLink(item, 'markdown', cdnId, customTemplate) : ' ';
    });
    rows.push(`| ${cells.join(' | ')} |`);
  }

  return rows.join('\n');
}
