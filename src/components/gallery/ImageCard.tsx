import { useState } from 'react';
import clsx from 'clsx';
import {
  Check,
  ExternalLink,
  Info,
  Link2,
  Loader2,
  Star,
  Trash2,
} from 'lucide-react';
import { useResolvedImageSrc } from '@/hooks/useResolvedImageSrc';
import { fetchSignedDownloadUrl } from '@/services/githubApi';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import type { GalleryImage, LinkFormat } from '@/types';
import { copyTextToClipboard } from '@/utils/clipboard';
import { formatBytes } from '@/utils/formatters';
import { buildCdnUrl, formatImageLink } from '@/utils/linkBuilder';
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
  const getActiveProfile = useConfigStore((s) => s.getActiveProfile);

  const selectedIds = useGalleryStore((s) => s.selectedIds);
  const toggleSelect = useGalleryStore((s) => s.toggleSelect);
  const toggleFavorite = useGalleryStore((s) => s.toggleFavorite);
  const setInspectorImageId = useGalleryStore((s) => s.setInspectorImageId);
  const setLightboxImageId = useGalleryStore((s) => s.setLightboxImageId);
  const deleteImages = useGalleryStore((s) => s.deleteImages);
  const enrichImageMetadata = useGalleryStore((s) => s.enrichImageMetadata);

  const pushToast = useToastStore((s) => s.pushToast);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [resolvingKey, setResolvingKey] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isSelected = selectedIds.includes(image.id);
  const hasSelectionMode = selectedIds.length > 0;

  const ensureBrowserOpenableImage = async (): Promise<GalleryImage> => {
    const activeProfile = getActiveProfile();
    const isPriv = Boolean(activeProfile?.isPrivate || image.isPrivateRepo);
    if (
      image.source === 'github' &&
      isPriv &&
      !image.downloadUrl &&
      activeProfile
    ) {
      try {
        const signed = await fetchSignedDownloadUrl(activeProfile, image.path);
        if (signed) {
          enrichImageMetadata(image.id, { downloadUrl: signed });
          return { ...image, isPrivateRepo: true, downloadUrl: signed };
        }
      } catch {
        // Fallback to standard URL builder
      }
    }
    return {
      ...image,
      isPrivateRepo: isPriv,
    };
  };

  const copyAs = async (
    e: React.MouseEvent,
    format: LinkFormat,
    label: string,
    btnKey: string,
  ) => {
    e.stopPropagation();
    setResolvingKey(btnKey);
    try {
      const targetImg = await ensureBrowserOpenableImage();
      const link = formatImageLink(
        targetImg,
        format,
        cdnProvider,
        customCdnTemplate,
      );
      await copyTextToClipboard(link);
      setCopiedKey(btnKey);
      setTimeout(
        () => setCopiedKey((prev) => (prev === btnKey ? null : prev)),
        1600,
      );

      if (image.source === 'demo') {
        pushToast({
          title: `已复制演示示例 ${label}`,
          description: '当前为本地演示图，连接您的 GitHub 仓库上传后即可获得真实公网直链',
          variant: 'info',
        });
      } else {
        pushToast({
          title: `已复制 ${label}`,
          description: link,
          variant: 'success',
        });
      }
    } finally {
      setResolvingKey(null);
    }
  };

  const handleOpenInBrowser = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (image.source === 'demo' && src) {
      window.open(src, '_blank', 'noopener,noreferrer');
      return;
    }
    const targetImg = await ensureBrowserOpenableImage();
    const directUrl = buildCdnUrl(targetImg, cdnProvider, customCdnTemplate);
    window.open(directUrl, '_blank', 'noopener,noreferrer');
  };

  const handleQuickDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    const res = await deleteImages([image.id], getActiveProfile());
    pushToast({
      title: res.deleted > 0 ? '已删除该图片' : '删除失败',
      variant: res.deleted > 0 ? 'success' : 'error',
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
    <article className={clsx(styles.card, isSelected && styles.cardSelected)}>
      {/* Clicking the image itself opens Fullscreen High-Res Lightbox immediately */}
      <div
        className={clsx(
          styles.thumbStage,
          backdropClass,
          !naturalAspect && styles.thumbUniform,
        )}
        style={aspectRatioStyle}
        onClick={() => setLightboxImageId(image.id)}
        title="点击查看大图预览"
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
      </div>

      {/* Clean, Unambiguous Footer Action Bar */}
      <div className={styles.cardFooter}>
        <div className={styles.cardNameRow}>
          <button
            type="button"
            className={styles.cardTitleBtn}
            onClick={() => setInspectorImageId(image.id)}
            title={`查看详情与全部外链：${image.path}`}
          >
            {image.name}
          </button>

          {image.dominantColors && image.dominantColors.length > 0 && (
            <span className={styles.paletteDots} title="图像主色调">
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

        <div className={styles.cardBottomBar}>
          <span className={`${styles.cardMetaText} tabular-nums`}>
            {image.width && image.height
              ? `${image.width}×${image.height} · `
              : ''}
            {formatBytes(image.size)}
          </span>

          <div className={styles.cardActionStrip}>
            <button
              type="button"
              className={clsx(
                styles.miniActionBtn,
                copiedKey === 'url' && styles.miniActionCopied,
              )}
              onClick={(e) =>
                void copyAs(e, 'url', '图片 URL 直链（浏览器可直接打开）', 'url')
              }
              title="复制可在浏览器地址栏直接打开的图片 URL 直链"
            >
              {resolvingKey === 'url' ? (
                <Loader2 size={11} className="spin-icon" />
              ) : copiedKey === 'url' ? (
                <Check size={11} />
              ) : (
                <Link2 size={11} />
              )}
              <span>{copiedKey === 'url' ? '已复制' : '直链'}</span>
            </button>

            <button
              type="button"
              className={clsx(
                styles.miniActionBtn,
                copiedKey === 'md' && styles.miniActionCopied,
              )}
              onClick={(e) => void copyAs(e, 'markdown', 'Markdown 语法', 'md')}
              title="复制博客/文档所用的 ![名称](链接) Markdown 格式"
            >
              {resolvingKey === 'md' ? (
                <Loader2 size={11} className="spin-icon" />
              ) : copiedKey === 'md' ? (
                '✓ MD'
              ) : (
                'MD'
              )}
            </button>

            <button
              type="button"
              className={styles.miniActionBtn}
              onClick={(e) => void handleOpenInBrowser(e)}
              title="在浏览器新标签页直接打开图片链接"
              aria-label={`新窗口打开 ${image.name}`}
            >
              <ExternalLink size={11} />
            </button>

            <button
              type="button"
              className={styles.miniActionBtn}
              onClick={() => setInspectorImageId(image.id)}
              title="打开右侧详情、标签与全格式面板"
              aria-label={`查看 ${image.name} 详情`}
            >
              <Info size={11} />
            </button>

            <button
              type="button"
              className={clsx(
                styles.miniActionBtn,
                confirmDelete && styles.miniActionDanger,
              )}
              onClick={(e) => void handleQuickDelete(e)}
              title="删除此图片"
              aria-label={`删除 ${image.name}`}
            >
              <Trash2 size={11} />
              {confirmDelete && <span>确认?</span>}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
