import {
  Globe,
  HelpCircle,
  Menu,
  Search,
  Settings,
  UploadCloud,
  X,
} from 'lucide-react';
import { CDN_PRESETS } from '@/constants/cdnPresets';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import type { CdnProviderId } from '@/types';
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

  const cdnProvider = useConfigStore((s) => s.cdnProvider);
  const setCdnProvider = useConfigStore((s) => s.setCdnProvider);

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
          <Search size={14} className={styles.searchIcon} />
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
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      <div className={styles.rightGroup}>
        {/* CDN Node Selector */}
        <div className={styles.cdnWrap} title="外链 CDN 加速节点切换">
          <Globe size={13} className={styles.cdnIcon} />
          <select
            aria-label="CDN 加速源"
            className={`select-field ${styles.cdnSelect}`}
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

        {/* Unmistakable Theme & Accent Picker */}
        <ThemePickerPopover />

        <button
          type="button"
          className="btn btn-icon"
          onClick={onOpenGuide}
          title="使用指南与快捷键说明"
          aria-label="打开使用指南"
        >
          <HelpCircle size={15} />
        </button>

        <button
          type="button"
          className="btn"
          onClick={onOpenSettings}
          title="GitHub 仓库与上传策略配置"
          aria-label="打开仓库设置"
        >
          <Settings size={14} />
          <span>仓库设置</span>
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onTriggerFileDialog}
        >
          <UploadCloud size={15} />
          <span>上传图片</span>
        </button>
      </div>
    </header>
  );
}
