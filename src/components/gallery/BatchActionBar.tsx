import { useState } from 'react';
import { Columns2, Copy, Download, Trash2, X } from 'lucide-react';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import type { GalleryImage, LinkFormat } from '@/types';
import { copyTextToClipboard, downloadTextFile } from '@/utils/clipboard';
import {
  buildCdnUrl,
  formatBatchLinks,
  formatMarkdownGridTable,
} from '@/utils/linkBuilder';
import styles from './GalleryViews.module.css';

export function BatchActionBar({ visibleImages }: { visibleImages: GalleryImage[] }) {
  const selectedIds = useGalleryStore((s) => s.selectedIds);
  const clearSelection = useGalleryStore((s) => s.clearSelection);
  const deleteImages = useGalleryStore((s) => s.deleteImages);

  const cdnProvider = useConfigStore((s) => s.cdnProvider);
  const customCdnTemplate = useConfigStore((s) => s.customCdnTemplate);
  const getActiveProfile = useConfigStore((s) => s.getActiveProfile);

  const pushToast = useToastStore((s) => s.pushToast);

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (selectedIds.length === 0) return null;

  const selectedSet = new Set(selectedIds);
  const selectedImages = visibleImages.filter((img) => selectedSet.has(img.id));

  const handleBatchCopy = async (format: LinkFormat, label: string) => {
    const output = formatBatchLinks(
      selectedImages,
      format,
      cdnProvider,
      customCdnTemplate,
    );
    await copyTextToClipboard(output);
    pushToast({
      title: `已批量复制 ${selectedImages.length} 条 ${label}`,
      variant: 'success',
    });
  };

  const handleExportManifest = () => {
    const manifest = selectedImages.map((img) => ({
      name: img.name,
      path: img.path,
      size: img.size,
      width: img.width,
      height: img.height,
      sha: img.sha,
      cdnUrl: buildCdnUrl(img, cdnProvider, customCdnTemplate),
      tags: img.tags,
    }));
    downloadTextFile(
      `prismhub-export-${Date.now()}.json`,
      JSON.stringify(manifest, null, 2),
    );
    pushToast({
      title: '已导出选中资产 JSON 清单',
      variant: 'info',
    });
  };

  const handleBatchDelete = async () => {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      setTimeout(() => setConfirmingDelete(false), 3500);
      return;
    }

    setIsDeleting(true);
    try {
      const res = await deleteImages(selectedIds, getActiveProfile());
      pushToast({
        title: `已删除 ${res.deleted} 张图片${res.failed ? `（${res.failed} 张失败）` : ''}`,
        variant: res.failed ? 'warning' : 'success',
      });
    } finally {
      setIsDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <div className={styles.batchBar} role="toolbar" aria-label="批量操作栏">
      <span style={{ fontSize: 13, fontWeight: 600, padding: '0 4px' }}>
        已选 <strong className="tabular-nums">{selectedImages.length}</strong> 项
      </span>

      <button
        type="button"
        className="btn btn-primary btn-sm"
        onClick={() => void handleBatchCopy('markdown', 'Markdown 链接')}
      >
        <Copy size={13} />
        批量复制 MD
      </button>

      <button
        type="button"
        className="btn btn-sm"
        onClick={() => void handleBatchCopy('url', 'URL 直链')}
      >
        复制全部直链
      </button>

      {selectedImages.length >= 2 && (
        <button
          type="button"
          className="btn btn-soft btn-sm"
          onClick={async () => {
            const gridMd = formatMarkdownGridTable(
              selectedImages,
              cdnProvider,
              customCdnTemplate,
              selectedImages.length === 3 ? 3 : 2,
            );
            await copyTextToClipboard(gridMd);
            pushToast({
              title: '已复制并排网格 Markdown 表格',
              description: '可直接粘贴至 GitHub README、Notion 或技术博客实现多图并排展示',
              variant: 'success',
            });
          }}
        >
          <Columns2 size={13} />
          并排拼图 MD
        </button>
      )}

      <button
        type="button"
        className="btn btn-sm"
        onClick={handleExportManifest}
      >
        <Download size={13} />
        导出清单
      </button>

      <button
        type="button"
        className="btn btn-danger btn-sm"
        disabled={isDeleting}
        onClick={() => void handleBatchDelete()}
      >
        <Trash2 size={13} />
        {isDeleting
          ? '删除中...'
          : confirmingDelete
            ? '再次点击确认删除'
            : '批量删除'}
      </button>

      <button
        type="button"
        className="btn btn-icon btn-sm"
        onClick={clearSelection}
        title="取消多选"
      >
        <X size={14} />
      </button>
    </div>
  );
}
