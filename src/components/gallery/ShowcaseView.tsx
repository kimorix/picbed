import { useEffect, useState } from 'react';
import clsx from 'clsx';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Expand,
  Folder,
  Palette,
  Star,
} from 'lucide-react';
import { useResolvedImageSrc } from '@/hooks/useResolvedImageSrc';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import type { GalleryImage, LinkFormat } from '@/types';
import { copyTextToClipboard } from '@/utils/clipboard';
import { formatBytes, formatRelativeDate } from '@/utils/formatters';
import { formatImageLink } from '@/utils/linkBuilder';
import styles from './GalleryViews.module.css';

interface ShowcaseViewProps {
  images: GalleryImage[];
}

function FilmstripThumb({
  image,
  active,
  onSelect,
}: {
  image: GalleryImage;
  active: boolean;
  onSelect: () => void;
}) {
  const { src, handleLoadError } = useResolvedImageSrc(image);
  return (
    <button
      type="button"
      className={clsx(styles.filmThumbBtn, active && styles.filmThumbActive)}
      onClick={onSelect}
      title={image.name}
    >
      {src && (
        <img
          src={src}
          alt={image.name}
          onError={handleLoadError}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      )}
    </button>
  );
}

export function ShowcaseView({ images }: ShowcaseViewProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const cdnProvider = useConfigStore((s) => s.cdnProvider);
  const customCdnTemplate = useConfigStore((s) => s.customCdnTemplate);
  const backdropStyle = useConfigStore((s) => s.backdropStyle);

  const toggleFavorite = useGalleryStore((s) => s.toggleFavorite);
  const setLightboxImageId = useGalleryStore((s) => s.setLightboxImageId);
  const setInspectorImageId = useGalleryStore((s) => s.setInspectorImageId);
  const pushToast = useToastStore((s) => s.pushToast);

  useEffect(() => {
    if (activeIndex >= images.length) {
      setActiveIndex(0);
    }
  }, [images.length, activeIndex]);

  const featured = images[activeIndex] || images[0] || null;
  const { src, handleLoadError } = useResolvedImageSrc(featured);

  if (!featured) return null;

  const ambientHex = featured.dominantColors?.[0] || '#6366f1';

  const handleCopyLink = async (format: LinkFormat, label: string) => {
    const text = formatImageLink(
      featured,
      format,
      cdnProvider,
      customCdnTemplate,
    );
    await copyTextToClipboard(text);
    pushToast({
      title: `已复制 ${label}`,
      description: text,
      variant: 'success',
    });
  };

  const handleCopyColor = async (hex: string) => {
    await copyTextToClipboard(hex);
    pushToast({
      title: `已复制色值 ${hex}`,
      variant: 'info',
    });
  };

  const backdropClass =
    backdropStyle === 'checkerboard'
      ? 'backdrop-checkerboard'
      : backdropStyle === 'light'
        ? 'backdrop-light'
        : 'backdrop-dark';

  return (
    <div className={styles.showcaseWrap}>
      <div className={styles.showcaseStage}>
        <div className={clsx(styles.showcaseCanvas, backdropClass)}>
          <div
            className={styles.ambientGlow}
            style={{ backgroundColor: ambientHex }}
          />
          {src && (
            <img
              src={src}
              alt={featured.name}
              className={styles.showcaseHeroImg}
              onError={handleLoadError}
              onClick={() => setLightboxImageId(featured.id)}
              style={{ cursor: 'zoom-in' }}
            />
          )}

          {images.length > 1 && (
            <>
              <button
                type="button"
                className="btn btn-icon"
                style={{ position: 'absolute', left: 16, zIndex: 3 }}
                onClick={() =>
                  setActiveIndex(
                    (prev) => (prev - 1 + images.length) % images.length,
                  )
                }
                aria-label="上一张作品"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className="btn btn-icon"
                style={{ position: 'absolute', right: 16, zIndex: 3 }}
                onClick={() =>
                  setActiveIndex((prev) => (prev + 1) % images.length)
                }
                aria-label="下一张作品"
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}
        </div>

        <div className={styles.showcaseMetaPane}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    wordBreak: 'break-word',
                  }}
                >
                  {featured.name}
                </div>
                <div
                  style={{
                    marginTop: 4,
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Folder size={13} />
                  <span>{featured.path}</span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-icon btn-sm"
                onClick={() => toggleFavorite(featured.id)}
                style={{
                  color: featured.favorite ? '#fbbf24' : 'var(--text-muted)',
                }}
                aria-label="切换星标收藏"
              >
                <Star
                  size={15}
                  fill={featured.favorite ? 'currentColor' : 'none'}
                />
              </button>
            </div>

            {featured.note && (
              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: 10,
                  background: 'var(--bg-input)',
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                }}
              >
                {featured.note}
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 10,
                fontSize: 12,
              }}
            >
              <div>
                <div style={{ color: 'var(--text-muted)' }}>图像尺寸</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>
                  {featured.width && featured.height
                    ? `${featured.width} × ${featured.height}`
                    : '自适应矢量'}
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>存储体积</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>
                  {formatBytes(featured.size)}
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>文件格式</div>
                <div
                  style={{
                    fontWeight: 600,
                    marginTop: 2,
                    textTransform: 'uppercase',
                  }}
                >
                  {featured.extension}
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>入库时间</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>
                  {formatRelativeDate(featured.createdAt)}
                </div>
              </div>
            </div>

            {featured.dominantColors && featured.dominantColors.length > 0 && (
              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--text-muted)',
                    marginBottom: 7,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Palette size={13} />
                  <span>视觉主色板（点击复制色值）</span>
                </div>
                <div className={styles.swatchStrip}>
                  {featured.dominantColors.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={styles.swatchChip}
                      onClick={() => void handleCopyColor(hex)}
                    >
                      <span
                        className={styles.colorDot}
                        style={{ width: 12, height: 12, backgroundColor: hex }}
                      />
                      <span>{hex}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 7 }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => void handleCopyLink('markdown', 'Markdown')}
              >
                <Copy size={14} />
                复制 Markdown
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void handleCopyLink('url', 'URL 直链')}
              >
                直链
              </button>
            </div>
            <div style={{ display: 'flex', gap: 7 }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{ flex: 1 }}
                onClick={() => setLightboxImageId(featured.id)}
              >
                <Expand size={13} />
                全屏灯箱缩放检视
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setInspectorImageId(featured.id)}
              >
                编辑标签与备注
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Filmstrip Rail */}
      <div className={styles.filmstrip} role="tablist" aria-label="展厅胶片导航">
        {images.map((img, idx) => (
          <FilmstripThumb
            key={img.id}
            image={img}
            active={idx === activeIndex}
            onSelect={() => setActiveIndex(idx)}
          />
        ))}
      </div>
    </div>
  );
}
