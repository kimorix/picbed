import clsx from 'clsx';
import {
  ArrowDownUp,
  CheckSquare,
  Grid2x2,
  ImageOff,
  UploadCloud,
} from 'lucide-react';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import type { BackdropStyle, GalleryImage, ImageOrientation, SortField } from '@/types';
import { BatchActionBar } from './BatchActionBar';
import styles from './GalleryViews.module.css';
import { ImageCard } from './ImageCard';
import { ListView } from './ListView';
import { MasonryView } from './MasonryView';
import { ShowcaseView } from './ShowcaseView';

interface GalleryContainerProps {
  images: GalleryImage[];
  onTriggerUpload: () => void;
}

const FORMAT_TABS = [
  { id: 'ALL', label: '全部格式' },
  { id: 'webp', label: 'WebP' },
  { id: 'png', label: 'PNG' },
  { id: 'jpg', label: 'JPG' },
  { id: 'svg', label: 'SVG' },
  { id: 'gif', label: 'GIF' },
];

const ORIENTATION_TABS: Array<{ id: 'ALL' | ImageOrientation; label: string }> = [
  { id: 'ALL', label: '全部比例' },
  { id: 'landscape', label: '横图' },
  { id: 'portrait', label: '竖图' },
  { id: 'square', label: '方图' },
];

export function GalleryContainer({
  images,
  onTriggerUpload,
}: GalleryContainerProps) {
  const viewMode = useConfigStore((s) => s.viewMode);
  const backdropStyle = useConfigStore((s) => s.backdropStyle);
  const setBackdropStyle = useConfigStore((s) => s.setBackdropStyle);

  const formatFilter = useGalleryStore((s) => s.formatFilter);
  const setFormatFilter = useGalleryStore((s) => s.setFormatFilter);
  const orientationFilter = useGalleryStore((s) => s.orientationFilter);
  const setOrientationFilter = useGalleryStore((s) => s.setOrientationFilter);
  const sortField = useGalleryStore((s) => s.sortField);
  const setSortField = useGalleryStore((s) => s.setSortField);
  const sortOrder = useGalleryStore((s) => s.sortOrder);
  const toggleSortOrder = useGalleryStore((s) => s.toggleSortOrder);
  const selectedIds = useGalleryStore((s) => s.selectedIds);
  const selectAll = useGalleryStore((s) => s.selectAll);
  const clearSelection = useGalleryStore((s) => s.clearSelection);

  const allSelected =
    images.length > 0 && images.every((img) => selectedIds.includes(img.id));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Filter & Sort Toolbar */}
      <div className={styles.filterBar}>
        <div className={styles.filterLeft}>
          <div className={styles.pillGroup} role="group" aria-label="格式筛选">
            {FORMAT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={clsx(
                  styles.filterPill,
                  formatFilter === tab.id && styles.filterPillActive,
                )}
                onClick={() => setFormatFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="画幅比例筛选"
            className="select-field"
            style={{ width: 'auto', height: 30, fontSize: 12 }}
            value={orientationFilter}
            onChange={(e) =>
              setOrientationFilter(e.target.value as 'ALL' | ImageOrientation)
            }
          >
            {ORIENTATION_TABS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.filterRight}>
          {/* Transparency Backdrop Switcher */}
          <div className="segmented" title="透明通道背景衬底">
            {(
              [
                { id: 'checkerboard', label: '棋盘格' },
                { id: 'dark', label: '深底' },
                { id: 'light', label: '浅底' },
              ] as Array<{ id: BackdropStyle; label: string }>
            ).map((bg) => (
              <button
                key={bg.id}
                type="button"
                className={`segmented-item ${backdropStyle === bg.id ? 'active' : ''}`}
                onClick={() => setBackdropStyle(bg.id)}
              >
                <Grid2x2 size={12} />
                {bg.label}
              </button>
            ))}
          </div>

          <select
            aria-label="排序字段"
            className="select-field"
            style={{ width: 'auto', height: 32, fontSize: 12 }}
            value={sortField}
            onChange={(e) => setSortField(e.target.value as SortField)}
          >
            <option value="createdAt">按上传时间</option>
            <option value="size">按文件体积</option>
            <option value="name">按文件名称</option>
            <option value="dimensions">按像素面积</option>
          </select>

          <button
            type="button"
            className="btn btn-sm"
            onClick={toggleSortOrder}
            title={sortOrder === 'desc' ? '当前降序' : '当前升序'}
          >
            <ArrowDownUp size={13} />
            {sortOrder === 'desc' ? '降序' : '升序'}
          </button>

          {images.length > 0 && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                allSelected
                  ? clearSelection()
                  : selectAll(images.map((img) => img.id))
              }
            >
              <CheckSquare size={13} />
              {allSelected ? '取消全选' : '全选'}
            </button>
          )}
        </div>
      </div>

      {/* Gallery Content */}
      {images.length === 0 ? (
        <div className={styles.emptyState}>
          <ImageOff size={38} style={{ color: 'var(--text-muted)' }} />
          <div style={{ fontSize: 15, fontWeight: 600 }}>
            当前筛选条件下暂无匹配图片
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', maxWidth: 420 }}>
            您可以切换左侧目录、清除顶部搜索词，或者直接拖拽 / 粘贴新图片上传至当前空间。
          </div>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 6 }}
            onClick={onTriggerUpload}
          >
            <UploadCloud size={16} />
            立即上传图片
          </button>
        </div>
      ) : viewMode === 'masonry' ? (
        <MasonryView images={images} />
      ) : viewMode === 'grid' ? (
        <div className={styles.uniformGrid}>
          {images.map((img) => (
            <ImageCard key={img.id} image={img} naturalAspect={false} />
          ))}
        </div>
      ) : viewMode === 'showcase' ? (
        <ShowcaseView images={images} />
      ) : (
        <ListView images={images} />
      )}

      <BatchActionBar visibleImages={images} />
    </div>
  );
}
