import { useState } from 'react';
import clsx from 'clsx';
import { Check, Copy, Expand, Star } from 'lucide-react';
import { useResolvedImageSrc } from '@/hooks/useResolvedImageSrc';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import type { GalleryImage, LinkFormat } from '@/types';
import { copyTextToClipboard } from '@/utils/clipboard';
import { formatBytes } from '@/utils/formatters';
import { formatImageLink } from '@/utils/linkBuilder';
import styles from './GalleryViews.module.css';

interface ImageCardProps {
  image: GalleryImage;
  naturalAspect?: boolean;
}

export function ImageCard({ image, naturalAspect = false }: ImageCardProps) {
  const { src, handleLoadError } = useResolvedImageSrc(image);

  const backdropStyle = useConfigStore((s) => s.backdropStyle);
  const cdnProvider = useConfigStore((s) => s.cdnProvider);
  const customCdnTemplate = useConfigStore((s) => s.customCdnTemplate);
  const preferredLinkFormat = useConfigStore((s) => s.preferredLinkFormat);

  const selectedIds = useGalleryStore((s) => s.selectedIds);
  const toggleSelect = useGalleryStore((s) => s.toggleSelect);
  const toggleFavorite = useGalleryStore((s) => s.toggleFavorite);
  const setInspectorImageId = useGalleryStore((s) => s.setInspectorImageId);
  const setLightboxImageId = useGalleryStore((s) => s.setLightboxImageId);

  const pushToast = useToastStore((s) => s.pushToast);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isSelected = selectedIds.includes(image.id);
  const hasSelectionMode = selectedIds.length > 0;

  const copyAs = async (e: React.MouseEvent, format: LinkFormat, label: string, btnKey: string) => {
    e.stopPropagation();
    const link = formatImageLink(image, format, cdnProvider, customCdnTemplate);
    await copyTextToClipboard(link);
    setCopiedKey(btnKey);
    setTimeout(() => setCopiedKey((prev) => (prev === btnKey ? null : prev)), 1500);
    pushToast({
      title: `已复制 ${label}`,
      description: link,
      variant: 'success',
    });
  };

  const backdropClass =
    backdropStyle === 'checkerboard'
      ? 'backdrop-checkerboard'
      : backdropStyle === 'light'
        ? 'backdrop-light'
        : 'backdrop-dark';

  const aspectRatioStyle =
    naturalAspect && image.width && image.height
      ? { aspectRatio: `${image.width} / ${image.height}` }
      : undefined;

  return (
    <article
      className={clsx(styles.card, isSelected && styles.cardSelected)}
      onClick={() => setInspectorImageId(image.id)}
      onDoubleClick={() => setLightboxImageId(image.id)}
    >
      <div
        className={clsx(
          styles.thumbStage,
          backdropClass,
          !naturalAspect && styles.thumbUniform,
        )}
        style={aspectRatioStyle}
      >
        <div className={styles.topBadges}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className={clsx(
                styles.selectBox,
                hasSelectionMode && styles.selectBoxVisible,
                isSelected && styles.selectBoxChecked,
              )}
              onClick={(e) => {
                e.stopPropagation();
                toggleSelect(image.id);
              }}
              aria-label={`选择 ${image.name}`}
            >
              {isSelected && <Check size={14} />}
            </button>
            <span className={styles.extTag}>{image.extension}</span>
          </div>

          <button
            type="button"
            className={clsx(styles.favBtn, image.favorite && styles.favBtnActive)}
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(image.id);
            }}
            aria-label={image.favorite ? '取消星标' : '设为星标'}
          >
            <Star size={14} fill={image.favorite ? 'currentColor' : 'none'} />
          </button>
        </div>

        {src && (
          <img
            src={src}
            alt={image.name}
            loading="lazy"
            onError={handleLoadError}
            className={clsx(
              styles.cardImg,
              naturalAspect ? styles.cardImgNatural : styles.cardImgCover,
            )}
          />
        )}

        <div className={styles.hoverOverlay}>
          <div className={styles.quickCopyRow}>
            <button
              type="button"
              className={styles.quickBtn}
              onClick={(e) => void copyAs(e, preferredLinkFormat, '默认格式外链', 'default')}
              title="按顶部所选格式一键复制"
            >
              {copiedKey === 'default' ? <Check size={12} /> : <Copy size={12} />}
              {copiedKey === 'default' ? '已复制' : '复制'}
            </button>
            <button
              type="button"
              className={styles.quickBtn}
              onClick={(e) => void copyAs(e, 'markdown', 'Markdown', 'md')}
            >
              {copiedKey === 'md' ? '✓ MD' : 'MD'}
            </button>
            <button
              type="button"
              className={styles.quickBtn}
              onClick={(e) => void copyAs(e, 'url', 'URL 直链', 'url')}
            >
              {copiedKey === 'url' ? '✓ URL' : 'URL'}
            </button>
          </div>

          <button
            type="button"
            className={styles.quickBtn}
            onClick={(e) => {
              e.stopPropagation();
              setLightboxImageId(image.id);
            }}
            title="全屏灯箱检视"
            aria-label={`全屏预览 ${image.name}`}
          >
            <Expand size={13} />
          </button>
        </div>
      </div>

      <div className={styles.cardFooter}>
        <div className={styles.cardNameRow}>
          <span className={styles.cardTitle} title={image.path}>
            {image.name}
          </span>
          {image.dominantColors && image.dominantColors.length > 0 && (
            <span className={styles.paletteDots} title="主色调提取">
              {image.dominantColors.slice(0, 4).map((hex) => (
                <span
                  key={hex}
                  className={styles.colorDot}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </span>
          )}
        </div>

        <div className={styles.cardSubRow}>
          <span className="tabular-nums">
            {image.width && image.height
              ? `${image.width} × ${image.height}`
              : image.folder || '根目录'}
          </span>
          <span className="tabular-nums">{formatBytes(image.size)}</span>
        </div>
      </div>
    </article>
  );
}
