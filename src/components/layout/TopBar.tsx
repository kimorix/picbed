import {
  Columns3,
  Globe,
  HelpCircle,
  LayoutGrid,
  List,
  Menu,
  Presentation,
  Search,
  Settings,
  UploadCloud,
  X,
} from 'lucide-react';
import { CDN_PRESETS, LINK_FORMAT_OPTIONS } from '@/constants/cdnPresets';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useUploadStore } from '@/stores/useUploadStore';
import type { CdnProviderId, LinkFormat, ViewMode } from '@/types';
import { ThemePickerPopover } from './ThemePickerPopover';
import styles from './TopBar.module.css';

interface TopBarProps {
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  onOpenMobileSidebar: () => void;
  onTriggerFileDialog: () => void;
}

export function TopBar({
  onOpenSettings,
  onOpenGuide,
  onOpenMobileSidebar,
  onTriggerFileDialog,
}: TopBarProps) {
  const searchQuery = useGalleryStore((s) => s.searchQuery);
  const setSearchQuery = useGalleryStore((s) => s.setSearchQuery);

  const viewMode = useConfigStore((s) => s.viewMode);
  const setViewMode = useConfigStore((s) => s.setViewMode);
  const cdnProvider = useConfigStore((s) => s.cdnProvider);
  const setCdnProvider = useConfigStore((s) => s.setCdnProvider);
  const preferredLinkFormat = useConfigStore((s) => s.preferredLinkFormat);
  const setPreferredLinkFormat = useConfigStore((s) => s.setPreferredLinkFormat);

  const tasksCount = useUploadStore((s) => s.tasks.length);
  const isWorkbenchExpanded = useUploadStore((s) => s.isWorkbenchExpanded);
  const setWorkbenchExpanded = useUploadStore((s) => s.setWorkbenchExpanded);

  const viewModes: Array<{ id: ViewMode; label: string; icon: React.ReactNode }> = [
    { id: 'masonry', label: '瀑布流', icon: <Columns3 size={14} /> },
    { id: 'grid', label: '网格', icon: <LayoutGrid size={14} /> },
    { id: 'showcase', label: '展厅', icon: <Presentation size={14} /> },
    { id: 'list', label: '列表', icon: <List size={14} /> },
  ];

  return (
    <header className={styles.topbar}>
      <div className={styles.leftGroup}>
        <button
          type="button"
          className={`btn btn-icon ${styles.menuBtn}`}
          onClick={onOpenMobileSidebar}
          aria-label="打开导航菜单"
        >
          <Menu size={17} />
        </button>

        <div className={styles.searchBox}>
          <Search size={15} className={styles.searchIcon} />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="搜索文件名、目录、标签或备注..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className={styles.clearSearch}
              onClick={() => setSearchQuery('')}
              aria-label="清空搜索"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className={styles.rightGroup}>
        {/* CDN Quick Switcher */}
        <div className={styles.cdnSelectWrap} title="外链 CDN 加速节点切换">
          <Globe size={13} />
          <select
            aria-label="CDN 加速源"
            className={styles.inlineSelect}
            value={cdnProvider}
            onChange={(e) => setCdnProvider(e.target.value as CdnProviderId)}
          >
            {CDN_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </div>

        {/* Default Copy Link Format */}
        <div className="segmented" role="group" aria-label="默认复制格式">
          {LINK_FORMAT_OPTIONS.slice(0, 4).map((fmt) => (
            <button
              key={fmt.id}
              type="button"
              className={`segmented-item ${preferredLinkFormat === fmt.id ? 'active' : ''}`}
              onClick={() => setPreferredLinkFormat(fmt.id as LinkFormat)}
              title={`默认复制为 ${fmt.label}`}
            >
              {fmt.shortLabel}
            </button>
          ))}
        </div>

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

        {/* Multi-Theme & Accent Palette Selector */}
        <ThemePickerPopover />

        <button
          type="button"
          className="btn btn-icon"
          onClick={onOpenGuide}
          title="使用指南与快捷键说明"
          aria-label="打开使用指南"
        >
          <HelpCircle size={16} />
        </button>

        <button
          type="button"
          className="btn btn-icon"
          onClick={onOpenSettings}
          title="GitHub 仓库与上传管线设置"
          aria-label="打开仓库设置"
        >
          <Settings size={16} />
        </button>

        {tasksCount > 0 && (
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => setWorkbenchExpanded(!isWorkbenchExpanded)}
          >
            队列 ({tasksCount})
          </button>
        )}

        <button
          type="button"
          className="btn btn-primary"
          onClick={onTriggerFileDialog}
        >
          <UploadCloud size={16} />
          <span>上传图片</span>
        </button>
      </div>
    </header>
  );
}
