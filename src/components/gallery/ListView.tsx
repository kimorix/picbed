import { Copy, Expand, Star } from 'lucide-react';
import { useResolvedImageSrc } from '@/hooks/useResolvedImageSrc';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import type { GalleryImage } from '@/types';
import { copyTextToClipboard } from '@/utils/clipboard';
import { formatBytes, formatRelativeDate } from '@/utils/formatters';
import { formatImageLink } from '@/utils/linkBuilder';
import styles from './GalleryViews.module.css';

function ListRow({ image }: { image: GalleryImage }) {
  const { src, handleLoadError } = useResolvedImageSrc(image);

  const cdnProvider = useConfigStore((s) => s.cdnProvider);
  const customCdnTemplate = useConfigStore((s) => s.customCdnTemplate);
  const preferredLinkFormat = useConfigStore((s) => s.preferredLinkFormat);

  const selectedIds = useGalleryStore((s) => s.selectedIds);
  const toggleSelect = useGalleryStore((s) => s.toggleSelect);
  const toggleFavorite = useGalleryStore((s) => s.toggleFavorite);
  const setInspectorImageId = useGalleryStore((s) => s.setInspectorImageId);
  const setLightboxImageId = useGalleryStore((s) => s.setLightboxImageId);

  const pushToast = useToastStore((s) => s.pushToast);
  const isSelected = selectedIds.includes(image.id);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const link = formatImageLink(
      image,
      preferredLinkFormat,
      cdnProvider,
      customCdnTemplate,
    );
    await copyTextToClipboard(link);
    pushToast({
      title: '已复制外链',
      description: link,
      variant: 'success',
    });
  };

  return (
    <tr
      onClick={() => setInspectorImageId(image.id)}
      style={{ cursor: 'pointer' }}
    >
      <td onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => toggleSelect(image.id)}
          aria-label={`勾选 ${image.name}`}
        />
      </td>
      <td>
        {src && (
          <img
            src={src}
            alt={image.name}
            className={`${styles.listThumb} backdrop-checkerboard`}
            onError={handleLoadError}
          />
        )}
      </td>
      <td>
        <div style={{ fontWeight: 600 }}>{image.name}</div>
        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
          {image.path}
        </div>
      </td>
      <td>
        <span
          style={{
            padding: '2px 7px',
            borderRadius: 6,
            background: 'var(--bg-input)',
            fontSize: 11,
            fontWeight: 600,
            textTransform: 'uppercase',
          }}
        >
          {image.extension}
        </span>
      </td>
      <td className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
        {image.width && image.height ? `${image.width} × ${image.height}` : '—'}
      </td>
      <td className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
        {formatBytes(image.size)}
      </td>
      <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
        {formatRelativeDate(image.createdAt)}
      </td>
      <td onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={(e) => void handleCopy(e)}
          >
            <Copy size={13} />
            复制
          </button>
          <button
            type="button"
            className="btn btn-icon btn-sm"
            onClick={() => setLightboxImageId(image.id)}
            title="全屏预览"
          >
            <Expand size={13} />
          </button>
          <button
            type="button"
            className="btn btn-icon btn-sm"
            onClick={() => toggleFavorite(image.id)}
            style={{
              color: image.favorite ? '#fbbf24' : 'var(--text-muted)',
            }}
            title="星标"
          >
            <Star size={13} fill={image.favorite ? 'currentColor' : 'none'} />
          </button>
        </div>
      </td>
    </tr>
  );
}

export function ListView({ images }: { images: GalleryImage[] }) {
  const selectedIds = useGalleryStore((s) => s.selectedIds);
  const selectAll = useGalleryStore((s) => s.selectAll);
  const clearSelection = useGalleryStore((s) => s.clearSelection);

  const allSelected =
    images.length > 0 && images.every((img) => selectedIds.includes(img.id));

  return (
    <div className={styles.tableWrap}>
      <table className={styles.listTable}>
        <thead>
          <tr>
            <th style={{ width: 38 }}>
              <input
                type="checkbox"
                checked={allSelected}
                onChange={(e) => {
                  if (e.target.checked) {
                    selectAll(images.map((i) => i.id));
                  } else {
                    clearSelection();
                  }
                }}
                aria-label="全选列表"
              />
            </th>
            <th style={{ width: 64 }}>缩略图</th>
            <th>文件名 / 仓库路径</th>
            <th>格式</th>
            <th>尺寸</th>
            <th>大小</th>
            <th>入库时间</th>
            <th>快捷操作</th>
          </tr>
        </thead>
        <tbody>
          {images.map((img) => (
            <ListRow key={img.id} image={img} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
