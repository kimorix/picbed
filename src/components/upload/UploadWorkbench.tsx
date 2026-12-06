import { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FolderOpen,
  Link2,
  Loader2,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import {
  NAMING_RULE_OPTIONS,
  OUTPUT_FORMAT_OPTIONS,
} from '@/constants/cdnPresets';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import { useUploadStore } from '@/stores/useUploadStore';
import type { NamingRule, OutputFormat } from '@/types';
import { copyTextToClipboard } from '@/utils/clipboard';
import { formatBytes } from '@/utils/formatters';
import { formatImageLink } from '@/utils/linkBuilder';
import styles from './UploadWorkbench.module.css';

interface UploadWorkbenchProps {
  onTriggerFileDialog: () => void;
  onTriggerFolderDialog: () => void;
}

export function UploadWorkbench({
  onTriggerFileDialog,
  onTriggerFolderDialog,
}: UploadWorkbenchProps) {
  const pipeline = useConfigStore((s) => s.pipeline);
  const updatePipeline = useConfigStore((s) => s.updatePipeline);
  const cdnProvider = useConfigStore((s) => s.cdnProvider);
  const customCdnTemplate = useConfigStore((s) => s.customCdnTemplate);
  const preferredLinkFormat = useConfigStore((s) => s.preferredLinkFormat);

  const activeFolder = useGalleryStore((s) => s.activeFolder);
  const githubImages = useGalleryStore((s) => s.githubImages);
  const demoImages = useGalleryStore((s) => s.demoImages);

  const tasks = useUploadStore((s) => s.tasks);
  const isWorkbenchExpanded = useUploadStore((s) => s.isWorkbenchExpanded);
  const setWorkbenchExpanded = useUploadStore((s) => s.setWorkbenchExpanded);
  const isRunningQueue = useUploadStore((s) => s.isRunningQueue);
  const enqueueFiles = useUploadStore((s) => s.enqueueFiles);
  const startUploadQueue = useUploadStore((s) => s.startUploadQueue);
  const retryFailedTasks = useUploadStore((s) => s.retryFailedTasks);
  const removeTask = useUploadStore((s) => s.removeTask);
  const clearCompletedTasks = useUploadStore((s) => s.clearCompletedTasks);

  const pushToast = useToastStore((s) => s.pushToast);

  const [showUrlImport, setShowUrlImport] = useState(false);
  const [remoteImageUrl, setRemoteImageUrl] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);

  const queuedCount = tasks.filter((t) => t.status === 'queued').length;
  const failedCount = tasks.filter((t) => t.status === 'error').length;

  const handleImportByUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = remoteImageUrl.trim();
    if (!url) return;
    setFetchingUrl(true);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const rawName = url.split('?')[0].split('/').pop() || `remote-${Date.now()}.png`;
      const file = new File([blob], rawName, {
        type: blob.type || 'image/png',
      });
      enqueueFiles([file], activeFolder);
      setRemoteImageUrl('');
      setShowUrlImport(false);
    } catch (err) {
      pushToast({
        title: '远程图片拉取受限',
        description:
          err instanceof Error
            ? `目标站点跨域或网络限制 (${err.message})，建议复制图片后直接按 Ctrl/⌘+V 粘贴上传`
            : '拉取失败',
        variant: 'warning',
      });
    } finally {
      setFetchingUrl(false);
    }
  };

  const handleCopyResultLink = async (resultImageId?: string) => {
    if (!resultImageId) return;
    const target =
      githubImages.find((i) => i.id === resultImageId) ||
      demoImages.find((i) => i.id === resultImageId);
    if (!target) return;
    const formatted = formatImageLink(
      target,
      preferredLinkFormat,
      cdnProvider,
      customCdnTemplate,
    );
    await copyTextToClipboard(formatted);
    pushToast({
      title: '已复制图片链接',
      description: formatted,
      variant: 'success',
    });
  };

  const destinationHint =
    activeFolder !== 'ALL' && activeFolder !== 'FAVORITES'
      ? `当前选定目录：/${activeFolder}`
      : `自动归档子目录：/${pipeline.targetSubDir || '根目录'}`;

  return (
    <section className={styles.workbench} aria-label="上传与智能处理工作台">
      <div
        className={styles.dropArea}
        onClick={onTriggerFileDialog}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onTriggerFileDialog();
          }
        }}
      >
        <div className={styles.dropLeft}>
          <div className={styles.dropIconOrb}>
            <UploadCloud size={24} />
          </div>
          <div>
            <div className={styles.dropHeadline}>
              <span>拖拽图片或文件夹至此，点击选择，或随时按</span>
              <span className={styles.kbdBadge}>⌘V / Ctrl+V</span>
              <span>极速粘贴截图</span>
            </div>
            <div className={styles.dropHint}>
              支持 PNG / JPG / WebP / SVG / GIF / AVIF 批量处理 · {destinationHint}
            </div>
          </div>
        </div>

        <div
          style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="btn btn-sm"
            onClick={onTriggerFolderDialog}
          >
            <FolderOpen size={14} />
            选择文件夹
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowUrlImport((v) => !v)}
          >
            <Link2 size={14} />
            URL 导入
          </button>
          {tasks.length > 0 && (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => setWorkbenchExpanded(!isWorkbenchExpanded)}
            >
              {isWorkbenchExpanded ? '收起队列' : `展开队列 (${tasks.length})`}
            </button>
          )}
        </div>
      </div>

      {/* Quick Pre-upload Pipeline Strip */}
      <div className={styles.pipelineBar}>
        <span className={styles.pipeItem}>
          <SlidersHorizontal size={13} />
          <strong>上传前处理：</strong>
        </span>

        <label className={styles.pipeItem}>
          <span>输出格式</span>
          <select
            className={styles.pipeSelect}
            value={pipeline.outputFormat}
            onChange={(e) =>
              updatePipeline({ outputFormat: e.target.value as OutputFormat })
            }
          >
            {OUTPUT_FORMAT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        {pipeline.outputFormat !== 'png' && (
          <label className={styles.pipeItem}>
            <span>画质 {Math.round(pipeline.quality * 100)}%</span>
            <input
              type="range"
              min={40}
              max={100}
              step={2}
              value={Math.round(pipeline.quality * 100)}
              onChange={(e) =>
                updatePipeline({ quality: Number(e.target.value) / 100 })
              }
              style={{ width: 76, accentColor: 'var(--accent-primary)' }}
            />
          </label>
        )}

        <label className={styles.pipeItem}>
          <span>命名规则</span>
          <select
            className={styles.pipeSelect}
            value={pipeline.namingRule}
            onChange={(e) =>
              updatePipeline({ namingRule: e.target.value as NamingRule })
            }
          >
            {NAMING_RULE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.pipeCheck}>
          <input
            type="checkbox"
            checked={pipeline.watermarkEnabled}
            onChange={(e) =>
              updatePipeline({ watermarkEnabled: e.target.checked })
            }
          />
          <span>角落水印</span>
        </label>

        <label className={styles.pipeCheck}>
          <input
            type="checkbox"
            checked={pipeline.autoUploadOnSelect}
            onChange={(e) =>
              updatePipeline({ autoUploadOnSelect: e.target.checked })
            }
          />
          <span>选图即传</span>
        </label>

        <label className={styles.pipeCheck}>
          <input
            type="checkbox"
            checked={pipeline.autoCopyAfterUpload}
            onChange={(e) =>
              updatePipeline({ autoCopyAfterUpload: e.target.checked })
            }
          />
          <Sparkles size={12} />
          <span>传完自动复制外链</span>
        </label>
      </div>

      {showUrlImport && (
        <form className={styles.urlForm} onSubmit={handleImportByUrl}>
          <input
            type="url"
            className="input-field"
            placeholder="输入远程图片直链 URL（例如 https://example.com/banner.png）..."
            value={remoteImageUrl}
            onChange={(e) => setRemoteImageUrl(e.target.value)}
            required
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={fetchingUrl}
          >
            {fetchingUrl ? '拉取中...' : '抓取并上传'}
          </button>
        </form>
      )}

      {/* Upload Queue Drawer */}
      {isWorkbenchExpanded && tasks.length > 0 && (
        <div className={styles.queueSection}>
          <div className={styles.queueHeader}>
            <div className={styles.queueTitle}>
              上传任务队列（共 {tasks.length} 项）
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {queuedCount > 0 && !isRunningQueue && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void startUploadQueue()}
                >
                  <Play size={13} />
                  开始上传 ({queuedCount})
                </button>
              )}
              {failedCount > 0 && !isRunningQueue && (
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => void retryFailedTasks()}
                >
                  <RotateCcw size={13} />
                  重试失败项 ({failedCount})
                </button>
              )}
              <button
                type="button"
                className="btn btn-sm"
                onClick={clearCompletedTasks}
              >
                清理已完成
              </button>
            </div>
          </div>

          <div className={styles.queueList}>
            {tasks.map((task) => {
              const savedRatio =
                task.processedSize && task.processedSize < task.originalSize
                  ? Math.round(
                      ((task.originalSize - task.processedSize) /
                        task.originalSize) *
                        100,
                    )
                  : 0;

              return (
                <div key={task.id} className={styles.taskCard}>
                  <img
                    src={task.previewUrl}
                    alt={task.targetName}
                    className={styles.taskThumb}
                  />
                  <div className={styles.taskInfo}>
                    <div className={styles.taskName} title={task.targetPath}>
                      {task.targetName}
                    </div>
                    <div className={styles.taskMeta}>
                      <span className="tabular-nums">
                        {formatBytes(task.originalSize)}
                        {task.processedSize
                          ? ` → ${formatBytes(task.processedSize)}`
                          : ''}
                      </span>
                      {savedRatio > 0 && (
                        <span className={styles.savingTag}>-{savedRatio}%</span>
                      )}
                      {task.status === 'error' && (
                        <span style={{ color: 'var(--danger)' }}>
                          {task.error || '失败'}
                        </span>
                      )}
                    </div>
                    {(task.status === 'processing' ||
                      task.status === 'uploading') && (
                      <div className={styles.progressTrack}>
                        <div
                          className={styles.progressFill}
                          style={{ width: `${task.progress}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {task.status === 'success' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-icon btn-sm"
                          onClick={() =>
                            void handleCopyResultLink(task.resultImageId)
                          }
                          title="复制外链"
                        >
                          <Copy size={13} />
                        </button>
                        <CheckCircle2
                          size={16}
                          style={{ color: 'var(--success)' }}
                        />
                      </>
                    )}
                    {(task.status === 'processing' ||
                      task.status === 'uploading') && (
                      <Loader2
                        size={16}
                        className="spin-icon"
                        style={{ color: 'var(--accent-primary)' }}
                      />
                    )}
                    {task.status === 'error' && (
                      <XCircle size={16} style={{ color: 'var(--danger)' }} />
                    )}
                    {task.status !== 'uploading' &&
                      task.status !== 'processing' && (
                        <button
                          type="button"
                          className="btn btn-icon btn-sm"
                          onClick={() => removeTask(task.id)}
                          title="从队列移除"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
