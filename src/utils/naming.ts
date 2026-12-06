import type { NamingRule } from '@/types';
import { normalizeRepoPath } from './base64';
import { getExtension, stripExtension } from './formatters';

function randomHex(length: number): string {
  const chars = '0123456789abcdef';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => chars[b % 16]).join('');
}

export function sanitizeBaseFilename(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[\\/:*?"<>|#%?&\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'image';
}

export function resolveDirectoryTemplate(
  baseDir: string,
  subDirTemplate: string,
  now = new Date(),
): string {
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  const resolvedSub = subDirTemplate
    .replace(/\{year\}/gi, year)
    .replace(/\{month\}/gi, month)
    .replace(/\{day\}/gi, day);

  return normalizeRepoPath(baseDir, resolvedSub);
}

export function generateTargetFilename(
  originalFilename: string,
  rule: NamingRule,
  targetExtension?: string,
  customPrefix = '',
  now = new Date(),
): string {
  const origExt = getExtension(originalFilename) || 'png';
  const ext = (targetExtension || origExt).toLowerCase().replace(/^\./, '');
  const stem = sanitizeBaseFilename(stripExtension(originalFilename));

  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const ms = String(now.getMilliseconds()).padStart(3, '0');
  const datePart = `${y}${m}${d}`;

  let coreName: string;
  switch (rule) {
    case 'timestamp_orig':
      coreName = `${datePart}-${hh}${mm}${ss}-${stem}`;
      break;
    case 'date_hash':
      coreName = `${datePart}-${randomHex(8)}`;
      break;
    case 'uuid':
      coreName =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${randomHex(8)}-${randomHex(4)}-4${randomHex(3)}-a${randomHex(3)}-${randomHex(12)}`;
      break;
    case 'timestamp':
      coreName = `${datePart}${hh}${mm}${ss}${ms}-${randomHex(3)}`;
      break;
    case 'original':
    default:
      coreName = stem;
      break;
  }

  const cleanPrefix = customPrefix ? `${sanitizeBaseFilename(customPrefix)}-` : '';
  return `${cleanPrefix}${coreName}.${ext}`;
}

export function appendUniqueSuffix(repoPath: string, suffix = randomHex(5)): string {
  const lastSlash = repoPath.lastIndexOf('/');
  const dir = lastSlash === -1 ? '' : repoPath.slice(0, lastSlash);
  const file = lastSlash === -1 ? repoPath : repoPath.slice(lastSlash + 1);
  const ext = getExtension(file);
  const stem = stripExtension(file);
  const nextName = ext ? `${stem}-${suffix}.${ext}` : `${stem}-${suffix}`;
  return normalizeRepoPath(dir, nextName);
}
