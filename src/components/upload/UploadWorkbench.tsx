import { useState } from 'react';
import clsx from 'clsx';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FolderOpen,
  Link2,
  Loader2,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  NAMING_RULE_OPTIONS,
  OUTPUT_FORMAT_OPTIONS,
} from '@/constants/cdnPresets';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import { useUploadStore } from '@/stores/useUploadStore';
import type { LinkFormat, NamingRule, OutputFormat } from '@/types';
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

  const [showPipelineDrawer, setShowPipelineDrawer] = useState(false);
  const [showUrlImport, setShowUrlImport] = useState(false);
  const [remoteImageUrl, setRemoteImageUrl] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const queuedCount = tasks.filter((t) => t.status === 'queued').length;
  const failedCount = tasks.filter((t) => t.status === 'error').length;
  const completedCount = tasks.filter((t) => t.status === 'success').length;

  // Compute overall batch upload progress when active
  const overallProgress =
    tasks.length > 0
      ? Math.round(
          tasks.reduce((sum, item) => sum + item.progress, 0) / tasks.length,
        )
      : 0;

  const currentFormatLabel =
    OUTPUT_FORMAT_OPTIONS.find((o) => o.id === pipeline.outputFormat)?.label ||
    pipeline.outputFormat;

  const handleImportByUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = remoteImageUrl.trim();
    if (!url) return;
    setFetchingUrl(true);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const rawName =
        url.split('?')[0].split('/').pop() || `remote-${Date.now()}.png`;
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

  const handleCopyResultLink = async (
    taskId: string,
    resultImageId: string | undefined,
    format: LinkFormat,
    label: string,
  ) => {
    if (!resultImageId) return;
    const target =
      githubImages.find((i) => i.id === resultImageId) ||
      demoImages.find((i) => i.id === resultImageId);
    if (!target) return;
    const formatted = formatImageLink(
      target,
      format,
      cdnProvider,
      customCdnTemplate,
    );
    await copyTextToClipboard(formatted);
    const key = `${taskId}-${format}`;
    setCopiedId(key);
    setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1500);
    pushToast({
      title: `已复制 ${label}`,
      description: formatted,
      variant: 'success',
    });
  };

  const destinationHint =
    activeFolder !== 'ALL' && activeFolder !== 'FAVORITES'
      ? `上传目标目录：/${activeFolder}`
      : `自动按日期归档至：/${pipeline.targetSubDir || '根目录'}`;

  return (
    <section className={styles.workbench} aria-label="上传与智能处理工作台">
      <div className={styles.dropShell}>
        {/* Dedicated Clickable Drop Target */}
        <div
          className={styles.dropZoneCard}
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
              <UploadCloud size={22} />
            </div>
            <div>
              <div className={styles.dropHeadline}>
                <span>拖拽图片或文件夹到此处，点击选择文件，或按</span>
                <span className={styles.kbdBadge}>⌘V / Ctrl+V</span>
                <span>直接粘贴截图上传</span>
              </div>
              <div className={styles.dropHint}>
                支持 PNG · JPG · WebP · SVG · GIF · AVIF 批量直传 · {destinationHint}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={(e) => {
              e.stopPropagation();
              onTriggerFileDialog();
            }}
          >
            <UploadCloud size={15} />
            选择本地图片
          </button>
        </div>

        {/* Clean Action & Toggle Strip */}
        <div className={styles.controlStrip}>
          <div className={styles.summaryLeft}>
            <label className="ui-switch-label">
              <input
                type="checkbox"
                className="ui-switch-input"
                checked={pipeline.autoUploadOnSelect}
                onChange={(e) =>
                  updatePipeline({ autoUploadOnSelect: e.target.checked })
                }
              />
              <span className="ui-switch-track">
                <span className="ui-switch-thumb" />
              </span>
              <span>选图即传</span>
            </label>

            <label className="ui-switch-label">
              <input
                type="checkbox"
                className="ui-switch-input"
                checked={pipeline.autoCopyAfterUpload}
                onChange={(e) =>
                  updatePipeline({ autoCopyAfterUpload: e.target.checked })
                }
              />
              <span className="ui-switch-track">
                <span className="ui-switch-thumb" />
              </span>
              <span>传完自动复制外链</span>
            </label>

            <span className={styles.summaryBadge}>
              <span>当前策略：{currentFormatLabel}</span>
              {pipeline.outputFormat !== 'png' && (
                <span>· 画质 {Math.round(pipeline.quality * 100)}%</span>
              )}
            </span>
          </div>

          <div className={styles.controlRight}>
            <button
              type="button"
              className={clsx(
                'btn btn-sm',
                showPipelineDrawer && 'btn-soft',
              )}
              onClick={() => setShowPipelineDrawer((v) => !v)}
            >
              <SlidersHorizontal size={13} />
              <span>压缩与命名参数</span>
              {showPipelineDrawer ? (
                <ChevronUp size={13} />
              ) : (
                <ChevronDown size={13} />
              )}
            </button>

            <button
              type="button"
              className="btn btn-sm"
              onClick={onTriggerFolderDialog}
            >
              <FolderOpen size={13} />
              上传文件夹
            </button>

            <button
              type="button"
              className={clsx('btn btn-sm', showUrlImport && 'btn-soft')}
              onClick={() => setShowUrlImport((v) => !v)}
            >
              <Link2 size={13} />
              URL 导入
            </button>

            {tasks.length > 0 && (
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => setWorkbenchExpanded(!isWorkbenchExpanded)}
              >
                {isWorkbenchExpanded
                  ? `收起队列 (${tasks.length})`
                  : `展开队列 (${tasks.length})`}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Preprocessing Parameter Panel */}
      {showPipelineDrawer && (
        <div className={styles.pipelineDrawer}>
          <div className={styles.pipeField}>
            <label className={styles.pipeLabel}>输出图像格式</label>
            <select
              className="select-field"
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
          </div>

          <div className={styles.pipeField}>
            <label className={styles.pipeLabel}>文件命名规则</label>
            <select
              className="select-field"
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
          </div>

          <div className={styles.pipeField}>
            <label className={styles.pipeLabel}>
              <span>压缩画质</span>
              <strong className="tabular-nums">
                {Math.round(pipeline.quality * 100)}%
              </strong>
            </label>
            <input
              type="range"
              className="ui-range"
              min={40}
              max={100}
              step={2}
              disabled={pipeline.outputFormat === 'png'}
              value={Math.round(pipeline.quality * 100)}
              onChange={(e) =>
                updatePipeline({ quality: Number(e.target.value) / 100 })
              }
              style={{ width: '100%', margin: '9px 0' }}
            />
          </div>

          <div className={styles.pipeField} style={{ paddingBottom: 6 }}>
            <label className="ui-switch-label">
              <input
                type="checkbox"
                className="ui-switch-input"
                checked={pipeline.watermarkEnabled}
                onChange={(e) =>
                  updatePipeline({ watermarkEnabled: e.target.checked })
                }
              />
              <span className="ui-switch-track">
                <span className="ui-switch-thumb" />
              </span>
              <span>自动叠加角落水印 ({pipeline.watermarkText})</span>
            </label>
          </div>
        </div>
      )}

      {showUrlImport && (
        <form className={styles.urlForm} onSubmit={handleImportByUrl}>
          <input
            type="url"
            className="input-field"
            placeholder="粘贴远程图片直链 URL（如 https://example.com/banner.png）..."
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

      {/* Prominent Global Batch Upload Progress Bar */}
      {isRunningQueue && tasks.length > 0 && (
        <div className={styles.batchBanner} role="status">
          <div className={styles.batchBannerTop}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Loader2 size={15} className="spin-icon" />
              <span>
                正在处理并上传图片（已完成 {completedCount} / {tasks.length} 张）
              </span>
            </span>
            <span className="tabular-nums">{overallProgress}%</span>
          </div>
          <div className={styles.globalProgressTrack}>
            <div
              className={styles.globalProgressFill}
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Unclipped Upload Queue List with Full Per-Item Progress Bars */}
      {isWorkbenchExpanded && tasks.length > 0 && (
        <div className={styles.queueSection}>
          <div className={styles.queueHeader}>
            <div className={styles.queueTitle}>
              <span>上传任务进度（共 {tasks.length} 项）</span>
            </div>
            <div style={{ display: 'flex', gap: 7 }}>
              {queuedCount > 0 && !isRunningQueue && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void startUploadQueue()}
                >
                  <Play size={12} />
                  开始上传 ({queuedCount})
                </button>
              )}
              {failedCount > 0 && !isRunningQueue && (
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => void retryFailedTasks()}
                >
                  <RotateCcw size={12} />
                  重试失败 ({failedCount})
                </button>
              )}
              {completedCount > 0 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={clearCompletedTasks}
                >
                  清空已完成
                </button>
              )}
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
              const isActive =
                task.status === 'processing' || task.status === 'uploading';

              return (
                <div key={task.id} className={styles.taskRow}>
                  <img
                    src={task.previewUrl}
                    alt={task.targetName}
                    className={styles.taskThumb}
                  />

                  <div className={styles.taskMain}>
                    <div className={styles.taskTopLine}>
                      <div className={styles.taskNameWrap}>
                        <span className={styles.taskName} title={task.targetPath}>
                          {task.targetName}
                        </span>
                        <span className={`${styles.taskSubMeta} tabular-nums`}>
                          {formatBytes(task.originalSize)}
                          {task.processedSize
                            ? ` → ${formatBytes(task.processedSize)}`
                            : ''}
                        </span>
                        {savedRatio > 0 && (
                          <span className={styles.savingBadge}>
                            省 {savedRatio}%
                          </span>
                        )}
                      </div>

                      <span
                        className={`${styles.taskStatusText} tabular-nums`}
                        style={{
                          color:
                            task.status === 'error'
                              ? 'var(--danger)'
                              : task.status === 'success'
                                ? 'var(--success)'
                                : 'var(--text-secondary)',
                        }}
                      >
                        {task.status === 'error'
                          ? task.error || '上传失败'
                          : `${task.stageLabel || ''} ${task.progress}%`}
                      </span>
                    </div>

                    {/* Always-Visible Per-Task Progress Bar */}
                    <div className={styles.taskProgressRow}>
                      <div
                        className={styles.taskTrack}
                        role="progressbar"
                        aria-valuenow={task.progress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className={clsx(
                            styles.taskFill,
                            isActive && styles.taskFillActive,
                            task.status === 'success' && styles.taskFillSuccess,
                            task.status === 'error' && styles.taskFillError,
                          )}
                          style={{ width: `${Math.max(4, task.progress)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className={styles.taskActions}>
                    {task.status === 'success' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() =>
                            void handleCopyResultLink(
                              task.id,
                              task.resultImageId,
                              'url',
                              '图片 URL 直链（浏览器可直接打开）',
                            )
                          }
                          title="复制可在浏览器地址栏直接打开的图片直链"
                        >
                          {copiedId === `${task.id}-url` ? (
                            <Check size={12} />
                          ) : (
                            <Copy size={12} />
                          )}
                          {copiedId === `${task.id}-url`
                            ? '已复制'
                            : '复制直链'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() =>
                            void handleCopyResultLink(
                              task.id,
                              task.resultImageId,
                              'markdown',
                              'Markdown 语法',
                            )
                          }
                          title="复制 ![名称](链接) Markdown 格式"
                        >
                          {copiedId === `${task.id}-markdown` ? '✓ MD' : 'MD'}
                        </button>
                      </>
                    )}

                    {!isActive && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => removeTask(task.id)}
                        title="从上传记录移除"
                        aria-label="从上传记录移除"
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
