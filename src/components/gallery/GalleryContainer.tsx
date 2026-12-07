import { useState } from 'react';
import clsx from 'clsx';
import {
  AlertTriangle,
  ArrowDownUp,
  CheckSquare,
  Columns3,
  Globe,
  ImageOff,
  LayoutGrid,
  List,
  Loader2,
  Presentation,
  UploadCloud,
} from 'lucide-react';
import { getRepoInfo, updateRepoVisibility } from '@/services/githubApi';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import type {
  BackdropStyle,
  GalleryImage,
  ImageOrientation,
  SortField,
  ViewMode,
} from '@/types';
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
  { id: 'ALL', label: '全部' },
  { id: 'webp', label: 'WebP' },
  { id: 'png', label: 'PNG' },
  { id: 'jpg', label: 'JPG' },
  { id: 'svg', label: 'SVG' },
  { id: 'gif', label: 'GIF' },
];

const ORIENTATION_TABS: Array<{ id: 'ALL' | ImageOrientation; label: string }> = [
  { id: 'ALL', label: '不限比例' },
  { id: 'landscape', label: '横图' },
  { id: 'portrait', label: '竖图' },
  { id: 'square', label: '方图' },
];

export function GalleryContainer({
  images,
  onTriggerUpload,
}: GalleryContainerProps) {
  const viewMode = useConfigStore((s) => s.viewMode);
  const setViewMode = useConfigStore((s) => s.setViewMode);
  const backdropStyle = useConfigStore((s) => s.backdropStyle);
  const setBackdropStyle = useConfigStore((s) => s.setBackdropStyle);
  const profiles = useConfigStore((s) => s.profiles);
  const activeProfileId = useConfigStore((s) => s.activeProfileId);
  const demoModeForced = useConfigStore((s) => s.demoModeForced);
  const upsertProfile = useConfigStore((s) => s.upsertProfile);
  const restrictSyncToBaseDir = useConfigStore((s) => s.restrictSyncToBaseDir);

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
  const syncFromGithub = useGalleryStore((s) => s.syncFromGithub);

  const pushToast = useToastStore((s) => s.pushToast);

  const [confirmMakePublic, setConfirmMakePublic] = useState(false);
  const [makingPublic, setMakingPublic] = useState(false);

  const activeProfile =
    !demoModeForced && activeProfileId
      ? profiles.find((p) => p.id === activeProfileId) || null
      : null;

  const allSelected =
    images.length > 0 && images.every((img) => selectedIds.includes(img.id));

  const viewModes: Array<{ id: ViewMode; label: string; icon: React.ReactNode }> = [
    { id: 'masonry', label: '瀑布流', icon: <Columns3 size={13} /> },
    { id: 'grid', label: '网格', icon: <LayoutGrid size={13} /> },
    { id: 'showcase', label: '展厅', icon: <Presentation size={13} /> },
    { id: 'list', label: '列表', icon: <List size={13} /> },
  ];

  const handleMakeRepoPublic = async () => {
    if (!activeProfile) return;
    if (!confirmMakePublic) {
      setConfirmMakePublic(true);
      setTimeout(() => setConfirmMakePublic(false), 4000);
      return;
    }

    setMakingPublic(true);
    try {
      // First check if user already switched the repo to Public on GitHub web
      const latestMeta = await getRepoInfo(
        activeProfile.token,
        activeProfile.owner,
        activeProfile.repo,
      );
      if (!latestMeta.private) {
        const updatedProfile = { ...activeProfile, isPrivate: false };
        upsertProfile(updatedProfile, true);
        await syncFromGithub(updatedProfile, restrictSyncToBaseDir);
        pushToast({
          title: `检测到仓库 ${activeProfile.repo} 已是公开库（Public）`,
          description: '状态已刷新，现在所有图片均可直接使用永久 jsDelivr 加速直链！',
          variant: 'success',
        });
        return;
      }

      await updateRepoVisibility(
        activeProfile.token,
        activeProfile.owner,
        activeProfile.repo,
        false,
      );
      const updatedProfile = { ...activeProfile, isPrivate: false };
      upsertProfile(updatedProfile, true);
      await syncFromGithub(updatedProfile, restrictSyncToBaseDir);
      pushToast({
        title: `已将仓库 ${activeProfile.repo} 设为公开（Public）`,
        description: '现在所有图片直链与 jsDelivr 加速链接均可永久在任意浏览器直接打开！',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: '当前令牌无修改仓库可见性权限',
        description:
          '请点击右侧「前往 GitHub 改公开」在网页端改为 Public 后，再点一次「同步仓库」即可刷新状态',
        variant: 'warning',
      });
    } finally {
      setMakingPublic(false);
      setConfirmMakePublic(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
      <div className={styles.galleryHeaderWrap}>
        {/* Actionable Private Repo Notice */}
        {activeProfile?.isPrivate && (
          <div className={styles.privateNotice}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle
                size={15}
                style={{ color: 'var(--warning)', flexShrink: 0 }}
              />
              <span>
                当前仓库 <strong>{activeProfile.owner}/{activeProfile.repo}</strong> 为<strong>私有库</strong>：点击卡片「直链」会自动生成带临时鉴权签名的链接供浏览器打开；若需<strong>永久不过期的公网直链与 jsDelivr 全球加速</strong>，建议将其转为公开仓库。
              </span>
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={makingPublic}
              onClick={() => void handleMakeRepoPublic()}
            >
              {makingPublic ? (
                <Loader2 size={12} className="spin-icon" />
              ) : (
                <Globe size={12} />
              )}
              {makingPublic
                ? '正在切换...'
                : confirmMakePublic
                  ? '再次点击确认转为 Public 公开库'
                  : '一键转为公开库 (Public)'}
            </button>
          </div>
        )}

        {/* Single-Line Crisp Gallery Toolbar */}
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
              style={{ width: 'auto', height: 29, fontSize: 12 }}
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
            {/* View Mode Switcher */}
            <div className="segmented" role="group" aria-label="视图切换">
              {viewModes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`segmented-item ${viewMode === m.id ? 'active' : ''}`}
                  onClick={() => setViewMode(m.id)}
                  title={`${m.label}视图`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            <select
              aria-label="图片衬底背景"
              className="select-field"
              style={{ width: 'auto', height: 31, fontSize: 12 }}
              value={backdropStyle}
              onChange={(e) => setBackdropStyle(e.target.value as BackdropStyle)}
              title="透明图片衬底背景"
            >
              <option value="checkerboard">衬底：透明格</option>
              <option value="light">衬底：纯白</option>
              <option value="dark">衬底：暗黑</option>
            </select>

            <select
              aria-label="排序字段"
              className="select-field"
              style={{ width: 'auto', height: 31, fontSize: 12 }}
              value={sortField}
              onChange={(e) => setSortField(e.target.value as SortField)}
            >
              <option value="createdAt">按上传时间</option>
              <option value="size">按文件体积</option>
              <option value="name">按文件名称</option>
              <option value="dimensions">按像素尺寸</option>
            </select>

            <button
              type="button"
              className="btn btn-sm"
              onClick={toggleSortOrder}
              title={sortOrder === 'desc' ? '当前降序' : '当前升序'}
            >
              <ArrowDownUp size={12} />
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
                <CheckSquare size={12} />
                {allSelected ? '取消全选' : '全选'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Gallery Content */}
      {images.length === 0 ? (
        <div className={styles.emptyState}>
          <ImageOff size={36} style={{ color: 'var(--text-muted)' }} />
          <div style={{ fontSize: 15, fontWeight: 600 }}>
            当前空间暂无图片资产
          </div>
          <div
            style={{
              fontSize: 12.5,
              color: 'var(--text-secondary)',
              maxWidth: 420,
            }}
          >
            直接按 ⌘V / Ctrl+V 粘贴截图、拖拽文件至此，或点击下方按钮即可上传第一张图片。
          </div>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 4 }}
            onClick={onTriggerUpload}
          >
            <UploadCloud size={15} />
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
