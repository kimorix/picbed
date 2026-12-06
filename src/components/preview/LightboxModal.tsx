import { useEffect, useState } from 'react';
import clsx from 'clsx';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FlipHorizontal2,
  Grid2x2,
  Maximize2,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useResolvedImageSrc } from '@/hooks/useResolvedImageSrc';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import type { BackdropStyle, GalleryImage } from '@/types';
import { copyTextToClipboard } from '@/utils/clipboard';
import { formatBytes } from '@/utils/formatters';
import { formatImageLink } from '@/utils/linkBuilder';
import styles from './Preview.module.css';

export function LightboxModal({ images }: { images: GalleryImage[] }) {
  const lightboxImageId = useGalleryStore((s) => s.lightboxImageId);
  const setLightboxImageId = useGalleryStore((s) => s.setLightboxImageId);

  const cdnProvider = useConfigStore((s) => s.cdnProvider);
  const customCdnTemplate = useConfigStore((s) => s.customCdnTemplate);
  const preferredLinkFormat = useConfigStore((s) => s.preferredLinkFormat);

  const pushToast = useToastStore((s) => s.pushToast);

  const currentIndex = images.findIndex((img) => img.id === lightboxImageId);
  const image = currentIndex >= 0 ? images[currentIndex] : null;
  const { src, handleLoadError } = useResolvedImageSrc(image);

  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flippedX, setFlippedX] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });
  const [localBackdrop, setLocalBackdrop] = useState<BackdropStyle>('dark');

  useEffect(() => {
    setZoom(1);
    setRotation(0);
    setFlippedX(false);
    setPan({ x: 0, y: 0 });
  }, [lightboxImageId]);

  if (!image) return null;

  const resetTransform = () => {
    setZoom(1);
    setRotation(0);
    setFlippedX(false);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.18 : -0.18;
    setZoom((prev) => Math.max(0.25, Math.min(5, Number((prev + delta).toFixed(2)))));
  };

  const handleCopy = async () => {
    const formatted = formatImageLink(
      image,
      preferredLinkFormat,
      cdnProvider,
      customCdnTemplate,
    );
    await copyTextToClipboard(formatted);
    pushToast({
      title: '已复制图片链接',
      description: formatted,
      variant: 'success',
    });
  };

  const stageBgClass =
    localBackdrop === 'checkerboard'
      ? 'backdrop-checkerboard'
      : localBackdrop === 'light'
        ? 'backdrop-light'
        : '';

  return (
    <div
      className={styles.lightboxOverlay}
      role="dialog"
      aria-modal="true"
      aria-label={`全屏灯箱预览 ${image.name}`}
    >
      <div className={styles.lightboxTop}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <strong style={{ fontSize: 14 }}>{image.name}</strong>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>
            {image.width && image.height
              ? `${image.width} × ${image.height} · `
              : ''}
            {formatBytes(image.size)} · {currentIndex + 1} / {images.length}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => void handleCopy()}
          >
            <Copy size={13} />
            复制外链
          </button>
          {src && (
            <a
              href={src}
              download={image.name}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm"
              style={{
                textDecoration: 'none',
                background: 'rgba(255,255,255,0.1)',
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.2)',
              }}
            >
              <Download size={13} />
              原图
            </a>
          )}
          <button
            type="button"
            className="btn btn-icon btn-sm"
            style={{
              background: 'rgba(255,255,255,0.1)',
              color: '#fff',
              borderColor: 'rgba(255,255,255,0.2)',
            }}
            onClick={() => setLightboxImageId(null)}
            aria-label="关闭灯箱"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div
        className={clsx(styles.lightboxStage, stageBgClass)}
        onWheel={handleWheel}
        onMouseDown={(e) => {
          setDragging(true);
          setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y });
        }}
        onMouseMove={(e) => {
          if (!dragging) return;
          setPan({ x: e.clientX - dragOrigin.x, y: e.clientY - dragOrigin.y });
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
        style={{ cursor: dragging ? 'grabbing' : 'grab' }}
      >
        {images.length > 1 && (
          <>
            <button
              type="button"
              className={styles.lightboxNavBtn}
              style={{ left: 20 }}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => {
                const prev =
                  images[(currentIndex - 1 + images.length) % images.length];
                setLightboxImageId(prev.id);
              }}
              aria-label="上一张"
            >
              <ChevronLeft size={22} />
            </button>

            <button
              type="button"
              className={styles.lightboxNavBtn}
              style={{ right: 20 }}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => {
                const next = images[(currentIndex + 1) % images.length];
                setLightboxImageId(next.id);
              }}
              aria-label="下一张"
            >
              <ChevronRight size={22} />
            </button>
          </>
        )}

        {src && (
          <img
            src={src}
            alt={image.name}
            draggable={false}
            onError={handleLoadError}
            style={{
              maxWidth: '88vw',
              maxHeight: '78vh',
              objectFit: 'contain',
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rotation}deg) scaleX(${
                flippedX ? -1 : 1
              })`,
              transition: dragging ? 'none' : 'transform 0.16s ease',
            }}
          />
        )}

        <div
          className={styles.lightboxDock}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className={styles.dockBtn}
            onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.25).toFixed(2))))}
            title="缩小"
          >
            <ZoomOut size={15} />
          </button>
          <span
            className="tabular-nums"
            style={{ fontSize: 12, minWidth: 46, textAlign: 'center' }}
          >
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            className={styles.dockBtn}
            onClick={() => setZoom((z) => Math.min(5, Number((z + 0.25).toFixed(2))))}
            title="放大"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            className={styles.dockBtn}
            onClick={resetTransform}
            title="复位视图"
          >
            <Maximize2 size={14} />
            复位
          </button>

          <span style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.16)' }} />

          <button
            type="button"
            className={styles.dockBtn}
            onClick={() => setRotation((r) => (r + 90) % 360)}
            title="顺时针旋转 90°"
          >
            <RotateCw size={14} />
            旋转
          </button>
          <button
            type="button"
            className={clsx(styles.dockBtn, flippedX && styles.dockBtnActive)}
            onClick={() => setFlippedX((f) => !f)}
            title="水平镜像翻转"
          >
            <FlipHorizontal2 size={14} />
            镜像
          </button>

          <span style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.16)' }} />

          {(['dark', 'checkerboard', 'light'] as BackdropStyle[]).map((bg) => (
            <button
              key={bg}
              type="button"
              className={clsx(
                styles.dockBtn,
                localBackdrop === bg && styles.dockBtnActive,
              )}
              onClick={() => setLocalBackdrop(bg)}
            >
              <Grid2x2 size={13} />
              {bg === 'dark' ? '暗底' : bg === 'checkerboard' ? '透明格' : '亮底'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
