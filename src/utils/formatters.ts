import { IMAGE_EXTENSIONS } from '@/constants/cdnPresets';
import type { ImageOrientation } from '@/types';

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(
    Math.floor(Math.log(bytes) / Math.log(k)),
    units.length - 1,
  );
  const value = bytes / Math.pow(k, idx);
  return `${idx === 0 ? Math.round(value) : value.toFixed(decimals)} ${units[idx]}`;
}

export function formatRelativeDate(isoString: string, nowMs = Date.now()): string {
  const date = new Date(isoString);
  const ts = date.getTime();
  if (Number.isNaN(ts)) return isoString;

  const diffSec = Math.floor((nowMs - ts) / 1000);
  if (diffSec < 45) return '刚刚';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
  if (diffSec < 86400 * 7) return `${Math.floor(diffSec / 86400)} 天前`;

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function getExtension(filename: string): string {
  const clean = filename.split('?')[0].split('#')[0];
  const lastDot = clean.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === clean.length - 1) return '';
  return clean.slice(lastDot + 1).toLowerCase();
}

export function stripExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot <= 0) return filename;
  return filename.slice(0, lastDot);
}

export function getMimeByExtension(ext: string): string {
  const normalized = ext.toLowerCase().replace(/^\./, '');
  const map: Record<string, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    svg: 'image/svg+xml',
    avif: 'image/avif',
    bmp: 'image/bmp',
    ico: 'image/x-icon',
  };
  return map[normalized] || 'application/octet-stream';
}

export function isSupportedImagePath(path: string): boolean {
  const ext = getExtension(path);
  return IMAGE_EXTENSIONS.has(ext);
}

export function getOrientation(width?: number, height?: number): ImageOrientation {
  if (!width || !height) return 'landscape';
  const ratio = width / height;
  if (ratio > 1.12) return 'landscape';
  if (ratio < 0.88) return 'portrait';
  return 'square';
}

export function extractFolderFromPath(repoPath: string): string {
  const normalized = repoPath.replace(/^\/+|\/+$/g, '');
  const idx = normalized.lastIndexOf('/');
  return idx === -1 ? '' : normalized.slice(0, idx);
}

export function extractNameFromPath(repoPath: string): string {
  const normalized = repoPath.replace(/^\/+|\/+$/g, '');
  const idx = normalized.lastIndexOf('/');
  return idx === -1 ? normalized : normalized.slice(idx + 1);
}
