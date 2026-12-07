import type { UploadPipelineSettings } from '@/types';
import { getExtension, getMimeByExtension } from './formatters';

export interface ProcessedImageResult {
  blob: Blob;
  extension: string;
  mimeType: string;
  width?: number;
  height?: number;
  wasModified: boolean;
}

function loadHtmlImage(blobUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('图像解码超时'));
    }, 5000);
    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error('无法解码图像文件'));
    };
    img.src = blobUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas 图像编码失败'));
      },
      mimeType,
      quality,
    );
  });
}

function drawWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  settings: UploadPipelineSettings,
): void {
  const text = settings.watermarkText.trim();
  if (!settings.watermarkEnabled || !text) return;

  const fontSize = Math.max(14, Math.min(48, Math.round(Math.min(width, height) * 0.032)));
  const paddingX = Math.round(fontSize * 0.85);
  const paddingY = Math.round(fontSize * 0.48);
  const margin = Math.round(fontSize * 1.1);

  ctx.save();
  ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textBaseline = 'middle';

  const metrics = ctx.measureText(text);
  const boxW = metrics.width + paddingX * 2;
  const boxH = fontSize + paddingY * 2;

  let x = width - boxW - margin;
  let y = height - boxH - margin;

  if (settings.watermarkPosition === 'bottom-left') {
    x = margin;
    y = height - boxH - margin;
  } else if (settings.watermarkPosition === 'center') {
    x = (width - boxW) / 2;
    y = (height - boxH) / 2;
  }

  ctx.globalAlpha = Math.max(0.1, Math.min(1, settings.watermarkOpacity));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
  ctx.beginPath();
  const radius = Math.round(boxH / 2);
  ctx.roundRect(x, y, boxW, boxH, radius);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, x + paddingX, y + boxH / 2 + 1);
  ctx.restore();
}

export async function processImageBeforeUpload(
  file: File,
  settings: UploadPipelineSettings,
): Promise<ProcessedImageResult> {
  const origExt = getExtension(file.name) || 'png';
  const origMime = file.type || getMimeByExtension(origExt);

  // Preserve vector SVGs and animated GIFs without rasterizing unless user forces format conversion on non-SVG
  if (origExt === 'svg' || origMime === 'image/svg+xml' || origExt === 'gif' || origExt === 'ico') {
    return {
      blob: file,
      extension: origExt,
      mimeType: origMime,
      wasModified: false,
    };
  }

  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return {
      blob: file,
      extension: origExt,
      mimeType: origMime,
      wasModified: false,
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;

    let targetW = naturalW;
    let targetH = naturalH;
    const maxDim = settings.maxDimension;
    const needsResize = maxDim > 0 && Math.max(naturalW, naturalH) > maxDim;

    if (needsResize) {
      const scale = maxDim / Math.max(naturalW, naturalH);
      targetW = Math.max(1, Math.round(naturalW * scale));
      targetH = Math.max(1, Math.round(naturalH * scale));
    }

    let targetExt = origExt;
    let targetMime = origMime;
    if (settings.outputFormat === 'webp') {
      targetExt = 'webp';
      targetMime = 'image/webp';
    } else if (settings.outputFormat === 'jpeg') {
      targetExt = 'jpg';
      targetMime = 'image/jpeg';
    } else if (settings.outputFormat === 'png') {
      targetExt = 'png';
      targetMime = 'image/png';
    }

    const hasWatermark = settings.watermarkEnabled && Boolean(settings.watermarkText.trim());
    const formatChanged = targetMime !== origMime;

    // Fast path: original format, no resize, no watermark, and quality >= 0.99
    if (!needsResize && !hasWatermark && !formatChanged && settings.quality >= 0.99) {
      return {
        blob: file,
        extension: origExt,
        mimeType: origMime,
        width: naturalW,
        height: naturalH,
        wasModified: false,
      };
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        blob: file,
        extension: origExt,
        mimeType: origMime,
        width: naturalW,
        height: naturalH,
        wasModified: false,
      };
    }

    if (targetMime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);
    drawWatermark(ctx, targetW, targetH, settings);

    const encoded = await canvasToBlob(canvas, targetMime, settings.quality);

    // Guard against size inflation when neither resize, watermark, nor explicit format switch was requested
    if (!needsResize && !hasWatermark && !formatChanged && encoded.size >= file.size) {
      return {
        blob: file,
        extension: origExt,
        mimeType: origMime,
        width: naturalW,
        height: naturalH,
        wasModified: false,
      };
    }

    return {
      blob: encoded,
      extension: targetExt,
      mimeType: encoded.type || targetMime,
      width: targetW,
      height: targetH,
      wasModified: true,
    };
  } catch {
    return {
      blob: file,
      extension: origExt,
      mimeType: origMime,
      wasModified: false,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
