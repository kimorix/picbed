import { useState } from 'react';
import clsx from 'clsx';
import {
  Folder,
  FolderPlus,
  GitBranch,
  Github,
  Images,
  Lock,
  RefreshCw,
  RotateCcw,
  Settings2,
  Sparkles,
  Star,
  Unlock,
  X,
} from 'lucide-react';
import { useConfigStore } from '@/stores/useConfigStore';
import { applyMetadataOverlay, useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import type { GalleryImage } from '@/types';
import { formatBytes } from '@/utils/formatters';
import styles from './Sidebar.module.css';

interface SidebarProps {
  allSourceImages: GalleryImage[];
  onOpenSettings: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  allSourceImages,
  onOpenSettings,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const profiles = useConfigStore((s) => s.profiles);
  const activeProfileId = useConfigStore((s) => s.activeProfileId);
  const demoModeForced = useConfigStore((s) => s.demoModeForced);
  const restrictSyncToBaseDir = useConfigStore((s) => s.restrictSyncToBaseDir);
  const setActiveProfile = useConfigStore((s) => s.setActiveProfile);

  const metadataMap = useGalleryStore((s) => s.metadataMap);
  const activeFolder = useGalleryStore((s) => s.activeFolder);
  const setActiveFolder = useGalleryStore((s) => s.setActiveFolder);
  const remoteFolders = useGalleryStore((s) => s.remoteFolders);
  const customFolders = useGalleryStore((s) => s.customFolders);
  const createCustomFolder = useGalleryStore((s) => s.createCustomFolder);
  const isSyncing = useGalleryStore((s) => s.isSyncing);
  const syncFromGithub = useGalleryStore((s) => s.syncFromGithub);
  const resetDemoGallery = useGalleryStore((s) => s.resetDemoGallery);

  const pushToast = useToastStore((s) => s.pushToast);

  const [addingFolder, setAddingFolder] = useState(false);
  const [newFolderInput, setNewFolderInput] = useState('');

  const activeProfile =
    !demoModeForced && activeProfileId
      ? profiles.find((p) => p.id === activeProfileId) || null
      : null;

  const enrichedImages = allSourceImages.map((img) =>
    applyMetadataOverlay(img, metadataMap),
  );

  const favoriteCount = enrichedImages.filter((i) => i.favorite).length;
  const totalBytes = enrichedImages.reduce((acc, i) => acc + (i.size || 0), 0);
  const savedBytes = enrichedImages.reduce((acc, i) => {
    if (i.originalSize && i.originalSize > i.size) {
      return acc + (i.originalSize - i.size);
    }
    return acc;
  }, 0);

  // Build folder counts
  const folderCounts = new Map<string, number>();
  const baseFolderList = activeProfile ? remoteFolders : customFolders;
  for (const f of baseFolderList) {
    if (f) folderCounts.set(f, 0);
  }
  for (const img of enrichedImages) {
    if (img.folder) {
      folderCounts.set(img.folder, (folderCounts.get(img.folder) || 0) + 1);
    }
  }
  const sortedFolders = Array.from(folderCounts.entries()).sort((a, b) =>
    a[0].localeCompare(b[0], 'zh-CN'),
  );

  const handleSync = async () => {
    if (!activeProfile) return;
    try {
      const res = await syncFromGithub(activeProfile, restrictSyncToBaseDir);
      pushToast({
        title: 'GitHub 仓库同步完成',
        description: `已索引 ${res.count} 张云端图片资产`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: '同步仓库失败',
        description: err instanceof Error ? err.message : '请检查网络与 Token 权限',
        variant: 'error',
      });
    }
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderInput.trim()) return;
    createCustomFolder(newFolderInput);
    setNewFolderInput('');
    setAddingFolder(false);
    pushToast({
      title: '已创建并切换目标目录',
      description: `新上传图片将自动归入 ${newFolderInput.trim()}`,
      variant: 'info',
    });
  };

  return (
    <>
      {mobileOpen && (
        <div
          className={styles.mobileBackdrop}
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={clsx(styles.sidebar, mobileOpen && styles.sidebarOpen)}
        aria-label="图床侧边导航栏"
      >
        <div className={styles.brandRow}>
          <div className={styles.brandLeft}>
            <div className={styles.logoMark}>
              <Sparkles size={19} />
            </div>
            <div>
              <div className={styles.brandTitle}>PrismHub 星图床</div>
              <div className={styles.brandSub}>GitHub 视觉资产工作台</div>
            </div>
          </div>
          <button
            type="button"
            className={clsx('btn btn-icon', styles.mobileClose)}
            onClick={onCloseMobile}
            aria-label="收起侧边栏"
          >
            <X size={16} />
          </button>
        </div>

        {/* Repository Connection Card */}
        <div className={clsx(styles.repoCard, !activeProfile && styles.repoCardDemo)}>
          <div className={styles.repoHeader}>
            <span className={styles.statusDotWrap}>
              <span className={activeProfile ? styles.dotOnline : styles.dotDemo} />
              {activeProfile ? 'GitHub 云端直连' : '本地演示沙盒'}
            </span>
            {profiles.length > 0 && (
              <select
                aria-label="切换仓库配置"
                className="select-field"
                style={{ height: 26, width: 'auto', padding: '0 6px', fontSize: 11.5 }}
                value={activeProfile ? activeProfile.id : '__DEMO__'}
                onChange={(e) => {
                  const val = e.target.value;
                  setActiveProfile(val === '__DEMO__' ? null : val);
                }}
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name || `${p.owner}/${p.repo}`}
                  </option>
                ))}
                <option value="__DEMO__">演示展厅沙盒</option>
              </select>
            )}
          </div>

          {activeProfile ? (
            <>
              <div className={styles.repoTitle} title={`${activeProfile.owner}/${activeProfile.repo}`}>
                {activeProfile.owner} / {activeProfile.repo}
              </div>
              <div className={styles.repoMeta}>
                <span className={styles.metaPill}>
                  <GitBranch size={11} />
                  {activeProfile.branch}
                </span>
                <span className={styles.metaPill}>
                  {activeProfile.isPrivate ? <Lock size={11} /> : <Unlock size={11} />}
                  {activeProfile.isPrivate ? '私有库' : '公开库'}
                </span>
                {activeProfile.baseDir && (
                  <span className={styles.metaPill}>/{activeProfile.baseDir}</span>
                )}
              </div>
              <div className={styles.repoActions}>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ flex: 1 }}
                  onClick={handleSync}
                  disabled={isSyncing}
                >
                  <RefreshCw size={13} className={isSyncing ? 'spin-icon' : ''} />
                  {isSyncing ? '同步中...' : '同步仓库'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={onOpenSettings}
                  title="配置仓库与策略"
                >
                  <Settings2 size={13} />
                  配置
                </button>
              </div>
            </>
          ) : (
            <>
              <div className={styles.repoTitle}>开箱即用 · 演示视觉图库</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                当前可体验压缩上传、瀑布流与多格式外链。配置 GitHub 令牌后即可将图片永久托管至您的仓库。
              </div>
              <div className={styles.repoActions}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={onOpenSettings}
                >
                  <Github size={13} />
                  连接 GitHub 仓库
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    resetDemoGallery();
                    pushToast({ title: '已重置精选演示图库', variant: 'info' });
                  }}
                  title="恢复默认演示图片"
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Collections & Folder Tree */}
        <div className={styles.navScroll}>
          <div className={styles.sectionGroup}>
            <div className={styles.sectionHeader}>
              <span>智能视图</span>
            </div>
            <button
              type="button"
              className={clsx(
                styles.navItem,
                activeFolder === 'ALL' && styles.navItemActive,
              )}
              onClick={() => {
                setActiveFolder('ALL');
                onCloseMobile();
              }}
            >
              <span className={styles.navLabel}>
                <Images size={16} />
                <span>全部图片资产</span>
              </span>
              <span className={styles.countBadge}>{enrichedImages.length}</span>
            </button>

            <button
              type="button"
              className={clsx(
                styles.navItem,
                activeFolder === 'FAVORITES' && styles.navItemActive,
              )}
              onClick={() => {
                setActiveFolder('FAVORITES');
                onCloseMobile();
              }}
            >
              <span className={styles.navLabel}>
                <Star size={16} />
                <span>星标精选收藏</span>
              </span>
              <span className={styles.countBadge}>{favoriteCount}</span>
            </button>
          </div>

          <div className={styles.sectionGroup}>
            <div className={styles.sectionHeader}>
              <span>仓库目录结构</span>
              <button
                type="button"
                className={styles.iconAction}
                onClick={() => setAddingFolder((v) => !v)}
              >
                <FolderPlus size={13} />
                新建
              </button>
            </div>

            {addingFolder && (
              <form className={styles.newFolderForm} onSubmit={handleCreateFolder}>
                <input
                  type="text"
                  className="input-field"
                  style={{ height: 30, fontSize: 12 }}
                  placeholder="如 blog/2026"
                  value={newFolderInput}
                  onChange={(e) => setNewFolderInput(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="btn btn-soft btn-sm">
                  确定
                </button>
              </form>
            )}

            {sortedFolders.length === 0 ? (
              <div style={{ padding: '10px 10px', fontSize: 12, color: 'var(--text-muted)' }}>
                暂无子目录，上传时将自动按规则创建目录
              </div>
            ) : (
              sortedFolders.map(([folder, count]) => (
                <button
                  key={folder}
                  type="button"
                  className={clsx(
                    styles.navItem,
                    activeFolder === folder && styles.navItemActive,
                  )}
                  onClick={() => {
                    setActiveFolder(folder);
                    onCloseMobile();
                  }}
                  title={folder}
                >
                  <span className={styles.navLabel}>
                    <Folder size={15} />
                    <span>{folder}</span>
                  </span>
                  <span className={styles.countBadge}>{count}</span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Storage Summary Footer */}
        <div className={styles.statsCard}>
          <div className={styles.statsGrid}>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>当前库容量</span>
              <span className={styles.statValue}>{formatBytes(totalBytes)}</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>资产总数</span>
              <span className={styles.statValue}>{enrichedImages.length} 张</span>
            </div>
          </div>
          {savedBytes > 0 && (
            <div className={styles.savedTag}>
              <span>智能压缩已省空间</span>
              <strong className="tabular-nums">{formatBytes(savedBytes)}</strong>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
