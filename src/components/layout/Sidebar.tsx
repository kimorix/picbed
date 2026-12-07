import { useState } from 'react';
import clsx from 'clsx';
import {
  Folder,
  FolderPlus,
  GitBranch,
  Github,
  Images,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  RotateCcw,
  Settings2,
  Sparkles,
  Star,
  Unlock,
  X,
} from 'lucide-react';
import { SURFACE_THEME_OPTIONS } from '@/constants/themePresets';
import { getRepoInfo, updateRepoVisibility } from '@/services/githubApi';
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
  const upsertProfile = useConfigStore((s) => s.upsertProfile);
  const sidebarCollapsed = useConfigStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useConfigStore((s) => s.toggleSidebarCollapsed);
  const theme = useConfigStore((s) => s.theme);
  const setTheme = useConfigStore((s) => s.setTheme);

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
  const [confirmToggleVis, setConfirmToggleVis] = useState(false);
  const [togglingVis, setTogglingVis] = useState(false);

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
      let profileToSync = activeProfile;
      try {
        const latestRepo = await getRepoInfo(
          activeProfile.token,
          activeProfile.owner,
          activeProfile.repo,
        );
        if (Boolean(latestRepo.private) !== Boolean(activeProfile.isPrivate)) {
          profileToSync = { ...activeProfile, isPrivate: latestRepo.private };
          upsertProfile(profileToSync, true);
        }
      } catch {
        // Continue syncing tree even if repo meta check fails
      }
      const res = await syncFromGithub(profileToSync, restrictSyncToBaseDir);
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

  const handleToggleRepoVisibility = async () => {
    if (!activeProfile) return;
    if (!confirmToggleVis) {
      setConfirmToggleVis(true);
      setTimeout(() => setConfirmToggleVis(false), 3500);
      return;
    }

    const targetPrivate = !activeProfile.isPrivate;
    setTogglingVis(true);
    try {
      await updateRepoVisibility(
        activeProfile.token,
        activeProfile.owner,
        activeProfile.repo,
        targetPrivate,
      );
      const updated = { ...activeProfile, isPrivate: targetPrivate };
      upsertProfile(updated, true);
      await syncFromGithub(updated, restrictSyncToBaseDir);
      pushToast({
        title: targetPrivate
          ? `已将仓库 ${activeProfile.repo} 转为私有库（Private）`
          : `已将仓库 ${activeProfile.repo} 转为公开库（Public）`,
        description: targetPrivate
          ? '外部无法直接浏览仓库，图床内已自动启用鉴权预览与签名直链'
          : '现在所有图片均可使用永久 jsDelivr 加速直链',
        variant: 'success',
      });
    } catch {
      pushToast({
        title: '当前令牌无修改仓库可见性权限',
        description:
          'Classic 令牌需勾选完整 repo，Fine-grained 令牌需开启 Administration 读写权限，或直接前往 GitHub 仓库 Settings 修改',
        variant: 'warning',
      });
    } finally {
      setTogglingVis(false);
      setConfirmToggleVis(false);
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

  // Collapsed Desktop Mini Rail View
  const isRail = sidebarCollapsed && !mobileOpen;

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
        className={clsx(
          styles.sidebar,
          isRail && styles.sidebarCollapsed,
          mobileOpen && styles.sidebarOpen,
        )}
        aria-label="图床侧边导航栏"
      >
        {/* Header */}
        <div className={clsx(styles.brandRow, isRail && styles.brandRowCollapsed)}>
          {!isRail && (
            <div className={styles.brandLeft}>
              <div className={styles.logoMark}>
                <Sparkles size={17} />
              </div>
              <div>
                <div className={styles.brandTitle}>PrismHub 星图床</div>
                <div className={styles.brandSub}>GitHub 视觉资产台</div>
              </div>
            </div>
          )}

          <button
            type="button"
            className={clsx(styles.collapseBtn, styles.desktopCollapseBtn)}
            onClick={toggleSidebarCollapsed}
            title={isRail ? '展开侧边栏 (⌘B)' : '收起侧边栏 (⌘B)'}
            aria-label={isRail ? '展开侧边栏' : '收起侧边栏'}
          >
            {isRail ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={17} />}
          </button>

          <button
            type="button"
            className={clsx('btn btn-icon btn-sm', styles.mobileClose)}
            onClick={onCloseMobile}
            aria-label="关闭移动端导航栏"
          >
            <X size={15} />
          </button>
        </div>

        {isRail ? (
          /* Compact 68px Icon Rail */
          <div className={styles.railList}>
            <button
              type="button"
              className={clsx(
                styles.railBtn,
                activeFolder === 'ALL' && styles.railBtnActive,
              )}
              onClick={() => setActiveFolder('ALL')}
              title={`全部图片资产 (${enrichedImages.length})`}
              aria-label="全部图片资产"
            >
              <Images size={18} />
            </button>

            <button
              type="button"
              className={clsx(
                styles.railBtn,
                activeFolder === 'FAVORITES' && styles.railBtnActive,
              )}
              onClick={() => setActiveFolder('FAVORITES')}
              title={`星标精选收藏 (${favoriteCount})`}
              aria-label="星标精选收藏"
            >
              <Star size={18} />
            </button>

            <div className={styles.railDivider} />

            {sortedFolders.slice(0, 5).map(([folder, count]) => (
              <button
                key={folder}
                type="button"
                className={clsx(
                  styles.railBtn,
                  activeFolder === folder && styles.railBtnActive,
                )}
                onClick={() => setActiveFolder(folder)}
                title={`目录：${folder} (${count})`}
              >
                <Folder size={17} />
              </button>
            ))}

            <div style={{ flex: 1 }} />

            {activeProfile && (
              <button
                type="button"
                className={styles.railBtn}
                onClick={() => void handleSync()}
                disabled={isSyncing}
                title="同步 GitHub 仓库"
              >
                <RefreshCw size={17} className={isSyncing ? 'spin-icon' : ''} />
              </button>
            )}

            <button
              type="button"
              className={styles.railBtn}
              onClick={onOpenSettings}
              title="GitHub 仓库与策略配置"
            >
              <Settings2 size={17} />
            </button>
          </div>
        ) : (
          /* Full Expanded Sidebar */
          <>
            <div
              className={clsx(
                styles.repoCard,
                !activeProfile && styles.repoCardDemo,
              )}
            >
              <div className={styles.repoHeader}>
                <span className={styles.statusDotWrap}>
                  <span
                    className={activeProfile ? styles.dotOnline : styles.dotDemo}
                  />
                  {activeProfile ? 'GitHub 已连接' : '演示沙盒模式'}
                </span>
                {activeProfile && (
                  <button
                    type="button"
                    className={styles.visibilityBadge}
                    style={{
                      border: '1px solid var(--border-subtle)',
                      cursor: togglingVis ? 'wait' : 'pointer',
                    }}
                    disabled={togglingVis}
                    onClick={() => void handleToggleRepoVisibility()}
                    title={
                      activeProfile.isPrivate
                        ? '当前为私有库，点击切换为公开库'
                        : '当前为公开库，点击切换为私有库'
                    }
                  >
                    {activeProfile.isPrivate ? (
                      <Lock size={10} />
                    ) : (
                      <Unlock size={10} />
                    )}
                    <span>
                      {togglingVis
                        ? '切换中...'
                        : confirmToggleVis
                          ? activeProfile.isPrivate
                            ? '确认转公开?'
                            : '确认转私有?'
                          : activeProfile.isPrivate
                            ? '私有库'
                            : '公开库'}
                    </span>
                  </button>
                )}
              </div>

              {profiles.length > 0 && (
                <select
                  aria-label="切换仓库配置"
                  className="select-field"
                  style={{ height: 31, fontSize: 12 }}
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
                  <option value="__DEMO__">本地演示图库</option>
                </select>
              )}

              {activeProfile ? (
                <>
                  <div
                    className={styles.repoTitle}
                    title={`${activeProfile.owner}/${activeProfile.repo}`}
                  >
                    {activeProfile.owner} / {activeProfile.repo}
                  </div>
                  <div className={styles.repoMeta}>
                    <span className={styles.metaPill}>
                      <GitBranch size={11} />
                      {activeProfile.branch}
                    </span>
                    {activeProfile.baseDir && (
                      <span className={styles.metaPill}>
                        /{activeProfile.baseDir}
                      </span>
                    )}
                  </div>
                  <div className={styles.repoActions}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => void handleSync()}
                      disabled={isSyncing}
                    >
                      <RefreshCw
                        size={12}
                        className={isSyncing ? 'spin-icon' : ''}
                      />
                      {isSyncing ? '同步中' : '同步仓库'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={onOpenSettings}
                    >
                      <Settings2 size={12} />
                      仓库设置
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div
                    style={{
                      fontSize: 11.5,
                      color: 'var(--text-secondary)',
                      lineHeight: 1.45,
                    }}
                  >
                    配置 GitHub Token 后即可将图片永久托管至您的仓库。
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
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
                      className="btn btn-icon btn-sm"
                      onClick={() => {
                        resetDemoGallery();
                        pushToast({ title: '已恢复默认演示图库', variant: 'info' });
                      }}
                      title="重置演示图库"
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
                  <span>视图空间</span>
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
                    <Images size={15} />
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
                    <Star size={15} />
                    <span>星标精选收藏</span>
                  </span>
                  <span className={styles.countBadge}>{favoriteCount}</span>
                </button>
              </div>

              <div className={styles.sectionGroup}>
                <div className={styles.sectionHeader}>
                  <span>仓库目录</span>
                  <button
                    type="button"
                    className={styles.newFolderTrigger}
                    onClick={() => setAddingFolder((v) => !v)}
                  >
                    <FolderPlus size={12} />
                    新建
                  </button>
                </div>

                {addingFolder && (
                  <form
                    className={styles.newFolderForm}
                    onSubmit={handleCreateFolder}
                  >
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
                      创建
                    </button>
                  </form>
                )}

                {sortedFolders.length === 0 ? (
                  <div
                    style={{
                      padding: '8px 10px',
                      fontSize: 11.5,
                      color: 'var(--text-muted)',
                    }}
                  >
                    暂无目录，上传图片后自动归档生成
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
                        <Folder size={14} />
                        <span>{folder}</span>
                      </span>
                      <span className={styles.countBadge}>{count}</span>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Footer: Instant Theme Swatch Strip + Storage Stats */}
            <div className={styles.footerStack}>
              <div className={styles.quickThemeRow}>
                <span className={styles.quickThemeLabel}>快速换肤</span>
                <div className={styles.swatchDots}>
                  {SURFACE_THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={clsx(
                        styles.swatchDotBtn,
                        theme === opt.id && styles.swatchDotActive,
                      )}
                      style={{ backgroundColor: opt.canvasHex }}
                      onClick={() => setTheme(opt.id)}
                      title={`切换底色：${opt.label}`}
                      aria-label={`切换底色为${opt.label}`}
                    />
                  ))}
                </div>
              </div>

              <div className={styles.statsCard}>
                <div className={styles.statsGrid}>
                  <div className={styles.statItem}>
                    <span className={styles.statLabel}>当前库容量</span>
                    <span className={styles.statValue}>
                      {formatBytes(totalBytes)}
                    </span>
                  </div>
                  <div className={styles.statItem}>
                    <span className={styles.statLabel}>资产总数</span>
                    <span className={styles.statValue}>
                      {enrichedImages.length} 张
                    </span>
                  </div>
                </div>
                {savedBytes > 0 && (
                  <div className={styles.savedTag}>
                    <span>累计压缩已省</span>
                    <strong className="tabular-nums">
                      {formatBytes(savedBytes)}
                    </strong>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
