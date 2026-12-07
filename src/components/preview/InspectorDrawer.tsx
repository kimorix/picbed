import { useEffect, useState } from 'react';
import {
  Copy,
  Download,
  Expand,
  ExternalLink,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { LINK_FORMAT_OPTIONS } from '@/constants/cdnPresets';
import { useResolvedImageSrc } from '@/hooks/useResolvedImageSrc';
import { fetchSignedDownloadUrl } from '@/services/githubApi';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import type { GalleryImage } from '@/types';
import { copyTextToClipboard } from '@/utils/clipboard';
import { formatBytes, formatRelativeDate } from '@/utils/formatters';
import { formatImageLink } from '@/utils/linkBuilder';
import styles from './Preview.module.css';

export function InspectorDrawer({ images }: { images: GalleryImage[] }) {
  const inspectorImageId = useGalleryStore((s) => s.inspectorImageId);
  const setInspectorImageId = useGalleryStore((s) => s.setInspectorImageId);
  const setLightboxImageId = useGalleryStore((s) => s.setLightboxImageId);
  const toggleFavorite = useGalleryStore((s) => s.toggleFavorite);
  const addTag = useGalleryStore((s) => s.addTag);
  const removeTag = useGalleryStore((s) => s.removeTag);
  const updateNote = useGalleryStore((s) => s.updateNote);
  const deleteImages = useGalleryStore((s) => s.deleteImages);
  const enrichImageMetadata = useGalleryStore((s) => s.enrichImageMetadata);

  const cdnProvider = useConfigStore((s) => s.cdnProvider);
  const customCdnTemplate = useConfigStore((s) => s.customCdnTemplate);
  const backdropStyle = useConfigStore((s) => s.backdropStyle);
  const getActiveProfile = useConfigStore((s) => s.getActiveProfile);

  const pushToast = useToastStore((s) => s.pushToast);

  const image = images.find((i) => i.id === inspectorImageId) || null;
  const { src, handleLoadError } = useResolvedImageSrc(image);

  const [tagInput, setTagInput] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setNoteDraft(image?.note || '');
    setConfirmDelete(false);

    // Proactively resolve signed download_url for Private Repo images when Inspector opens
    const activeProfile = getActiveProfile();
    if (
      image &&
      image.source === 'github' &&
      (activeProfile?.isPrivate || image.isPrivateRepo) &&
      !image.downloadUrl &&
      activeProfile
    ) {
      fetchSignedDownloadUrl(activeProfile, image.path)
        .then((signed) => {
          if (signed) {
            enrichImageMetadata(image.id, { downloadUrl: signed });
          }
        })
        .catch(() => {});
    }
  }, [image?.id, image?.note]);

  if (!image) return null;

  const handleCopy = async (value: string, label: string) => {
    await copyTextToClipboard(value);
    pushToast({
      title: `已复制 ${label}`,
      description: value,
      variant: 'success',
    });
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagInput.trim()) return;
    addTag(image.id, tagInput.trim());
    setTagInput('');
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3200);
      return;
    }
    const res = await deleteImages([image.id], getActiveProfile());
    pushToast({
      title: res.deleted > 0 ? '已删除该图片资产' : '删除失败',
      variant: res.deleted > 0 ? 'success' : 'error',
    });
  };

  const savedPercent =
    image.originalSize && image.originalSize > image.size
      ? Math.round(((image.originalSize - image.size) / image.originalSize) * 100)
      : 0;

  const backdropClass =
    backdropStyle === 'checkerboard'
      ? 'backdrop-checkerboard'
      : backdropStyle === 'light'
        ? 'backdrop-light'
        : 'backdrop-dark';

  return (
    <>
      <div
        className={styles.drawerBackdrop}
        onClick={() => setInspectorImageId(null)}
        aria-hidden="true"
      />
      <aside className={styles.drawer} aria-label="图片详情检视面板">
        <div className={styles.drawerHeader}>
          <div className={styles.drawerTitle} title={image.name}>
            {image.name}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={() => toggleFavorite(image.id)}
              style={{ color: image.favorite ? '#fbbf24' : 'var(--text-muted)' }}
              aria-label="切换星标"
            >
              <Star size={15} fill={image.favorite ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={() => setInspectorImageId(null)}
              aria-label="关闭详情面板"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className={styles.drawerBody}>
          <div className={`${styles.previewFrame} ${backdropClass}`}>
            {src && (
              <img
                src={src}
                alt={image.name}
                className={styles.previewImg}
                onError={handleLoadError}
              />
            )}
            <button
              type="button"
              className={`btn btn-sm ${styles.expandFloating}`}
              onClick={() => setLightboxImageId(image.id)}
            >
              <Expand size={13} />
              全屏灯箱
            </button>
          </div>

          {/* Multi-format Copy Section */}
          <div className={styles.section}>
            <div className={styles.sectionTitle}>多格式加速外链一键复制</div>
            {LINK_FORMAT_OPTIONS.map((fmt) => {
              const formatted = formatImageLink(
                image,
                fmt.id,
                cdnProvider,
                customCdnTemplate,
              );
              return (
                <div key={fmt.id} className={styles.linkRow}>
                  <span className={styles.linkLabel}>{fmt.label}</span>
                  <div className={styles.linkBox}>
                    <input
                      type="text"
                      readOnly
                      value={formatted}
                      className={styles.linkInput}
                      onFocus={(e) => e.currentTarget.select()}
                    />
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => void handleCopy(formatted, fmt.label)}
                    >
                      <Copy size={12} />
                      复制
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dominant Palette */}
          {image.dominantColors && image.dominantColors.length > 0 && (
            <div className={styles.section}>
              <div className={styles.sectionTitle}>视觉色彩提取（点击复制 HEX）</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {image.dominantColors.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className="btn btn-sm"
                    style={{ fontFamily: 'monospace', fontSize: 11.5 }}
                    onClick={() => void handleCopy(hex, `色值 ${hex}`)}
                  >
                    <span
                      style={{
                        width: 11,
                        height: 11,
                        borderRadius: '50%',
                        backgroundColor: hex,
                        border: '1px solid rgba(255,255,255,0.25)',
                      }}
                    />
                    {hex}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tags & Notes */}
          <div className={styles.section}>
            <div className={styles.sectionTitle}>分类标签与备注</div>
            <div className={styles.tagsWrap}>
              {image.tags.map((tag) => (
                <span key={tag} className={styles.tagChip}>
                  #{tag}
                  <button
                    type="button"
                    className={styles.tagRemove}
                    onClick={() => removeTag(image.id, tag)}
                    aria-label={`移除标签 ${tag}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <form
              onSubmit={handleAddTag}
              style={{ display: 'flex', gap: 6, marginTop: 4 }}
            >
              <input
                type="text"
                className="input-field"
                style={{ height: 32, fontSize: 12 }}
                placeholder="输入新标签按回车添加..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
              />
              <button type="submit" className="btn btn-sm">
                <Plus size={13} />
                添加
              </button>
            </form>

            <textarea
              className="input-field"
              style={{
                height: 64,
                padding: '8px 10px',
                resize: 'vertical',
                marginTop: 6,
              }}
              placeholder="记录图片用途、文章标题或设计说明..."
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              onBlur={() => updateNote(image.id, noteDraft)}
            />
          </div>

          {/* Metadata Specs */}
          <div className={styles.section}>
            <div className={styles.sectionTitle}>GitHub 存储元数据</div>
            <div className={styles.specGrid}>
              <div>
                <div className={styles.specKey}>仓库路径</div>
                <div className={styles.specVal}>{image.path}</div>
              </div>
              <div>
                <div className={styles.specKey}>所属仓库</div>
                <div className={styles.specVal}>
                  {image.owner}/{image.repo}@{image.branch}
                </div>
              </div>
              <div>
                <div className={styles.specKey}>像素分辨率</div>
                <div className={styles.specVal}>
                  {image.width && image.height
                    ? `${image.width} × ${image.height}`
                    : '矢量 / 自适应'}
                </div>
              </div>
              <div>
                <div className={styles.specKey}>文件大小</div>
                <div className={styles.specVal}>
                  {formatBytes(image.size)}
                  {savedPercent > 0 && (
                    <span style={{ color: 'var(--success)', marginLeft: 5 }}>
                      (-{savedPercent}%)
                    </span>
                  )}
                </div>
              </div>
              <div>
                <div className={styles.specKey}>Git Blob SHA</div>
                <div
                  className={styles.specVal}
                  style={{ fontFamily: 'monospace' }}
                >
                  {image.sha.slice(0, 12)}
                </div>
              </div>
              <div>
                <div className={styles.specKey}>入库时间</div>
                <div className={styles.specVal}>
                  {formatRelativeDate(image.createdAt)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.drawerFooter}>
          {src && (
            <a
              href={src}
              download={image.name}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm"
              style={{ textDecoration: 'none', flex: 1 }}
            >
              <Download size={14} />
              下载原图
            </a>
          )}
          {image.commitUrl && (
            <a
              href={image.commitUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm"
              style={{ textDecoration: 'none' }}
            >
              <ExternalLink size={14} />
              Commit
            </a>
          )}
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => void handleDelete()}
          >
            <Trash2 size={14} />
            {confirmDelete ? '确认删除？' : '删除'}
          </button>
        </div>
      </aside>
    </>
  );
}
