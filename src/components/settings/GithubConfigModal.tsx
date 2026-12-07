import { useEffect, useState } from 'react';
import clsx from 'clsx';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FolderGit2,
  Globe,
  Loader2,
  Plus,
  Save,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import {
  CDN_PRESETS,
  NAMING_RULE_OPTIONS,
  OUTPUT_FORMAT_OPTIONS,
} from '@/constants/cdnPresets';
import {
  createGithubRepo,
  getRepoInfo,
  listRepoBranches,
  listUserRepos,
  verifyGithubToken,
} from '@/services/githubApi';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import { useToastStore } from '@/stores/useToastStore';
import type {
  ConflictStrategy,
  GithubBranchSummary,
  GithubProfile,
  GithubRepoSummary,
  GithubUserInfo,
  NamingRule,
  OutputFormat,
  WatermarkPosition,
} from '@/types';
import { buildCdnUrl } from '@/utils/linkBuilder';
import styles from './SettingsModal.module.css';

interface GithubConfigModalProps {
  open: boolean;
  onClose: () => void;
}

type SettingsTab = 'github' | 'cdn' | 'pipeline';

export function GithubConfigModal({ open, onClose }: GithubConfigModalProps) {
  const profiles = useConfigStore((s) => s.profiles);
  const activeProfileId = useConfigStore((s) => s.activeProfileId);
  const upsertProfile = useConfigStore((s) => s.upsertProfile);
  const removeProfile = useConfigStore((s) => s.removeProfile);
  const restrictSyncToBaseDir = useConfigStore((s) => s.restrictSyncToBaseDir);
  const setRestrictSyncToBaseDir = useConfigStore(
    (s) => s.setRestrictSyncToBaseDir,
  );

  const cdnProvider = useConfigStore((s) => s.cdnProvider);
  const setCdnProvider = useConfigStore((s) => s.setCdnProvider);
  const customCdnTemplate = useConfigStore((s) => s.customCdnTemplate);
  const setCustomCdnTemplate = useConfigStore((s) => s.setCustomCdnTemplate);

  const pipeline = useConfigStore((s) => s.pipeline);
  const updatePipeline = useConfigStore((s) => s.updatePipeline);

  const syncFromGithub = useGalleryStore((s) => s.syncFromGithub);
  const pushToast = useToastStore((s) => s.pushToast);

  const [tab, setTab] = useState<SettingsTab>('github');

  // Form state for active or new profile
  const [editingId, setEditingId] = useState<string>('');
  const [aliasName, setAliasName] = useState('默认图床仓库');
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [owner, setOwner] = useState('');
  const [repo, setRepo] = useState('');
  const [branch, setBranch] = useState('main');
  const [baseDir, setBaseDir] = useState('images');
  const [commitTemplate, setCommitTemplate] = useState(
    'chore(picbed): upload {{filename}}',
  );
  const [conflictStrategy, setConflictStrategy] =
    useState<ConflictStrategy>('rename');
  const [isPrivateRepo, setIsPrivateRepo] = useState(false);

  // Remote verification state
  const [verifying, setVerifying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [verifiedUser, setVerifiedUser] = useState<GithubUserInfo | null>(null);
  const [userRepos, setUserRepos] = useState<GithubRepoSummary[]>([]);
  const [branches, setBranches] = useState<GithubBranchSummary[]>([]);

  // Quick create repo panel
  const [showCreateRepo, setShowCreateRepo] = useState(false);
  const [newRepoName, setNewRepoName] = useState('picbed-assets');
  const [newRepoPrivate, setNewRepoPrivate] = useState(false);
  const [creatingRepo, setCreatingRepo] = useState(false);

  const loadProfileIntoForm = (profile: GithubProfile | null) => {
    if (profile) {
      setEditingId(profile.id);
      setAliasName(profile.name);
      setToken(profile.token);
      setOwner(profile.owner);
      setRepo(profile.repo);
      setBranch(profile.branch);
      setBaseDir(profile.baseDir);
      setCommitTemplate(profile.commitTemplate);
      setConflictStrategy(profile.conflictStrategy);
      setIsPrivateRepo(Boolean(profile.isPrivate));
    } else {
      setEditingId(`profile-${Date.now()}`);
      setAliasName('GitHub 图床仓库');
      setToken('');
      setOwner('');
      setRepo('');
      setBranch('main');
      setBaseDir('images');
      setCommitTemplate('chore(picbed): upload {{filename}}');
      setConflictStrategy('rename');
      setIsPrivateRepo(false);
    }
    setVerifiedUser(null);
    setUserRepos([]);
    setBranches([]);
  };

  useEffect(() => {
    if (!open) return;
    const current =
      profiles.find((p) => p.id === activeProfileId) || profiles[0] || null;
    loadProfileIntoForm(current);
  }, [open]);

  if (!open) return null;

  const handleVerifyToken = async () => {
    if (!token.trim()) {
      pushToast({
        title: '请先填写 GitHub Personal Access Token',
        variant: 'warning',
      });
      return;
    }
    setVerifying(true);
    try {
      const [user, repos] = await Promise.all([
        verifyGithubToken(token),
        listUserRepos(token),
      ]);
      setVerifiedUser(user);
      setUserRepos(repos);
      if (!owner) {
        setOwner(user.login);
      }
      pushToast({
        title: `已认证 @${user.login}`,
        description: `共拉取到 ${repos.length} 个可访问仓库`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Token 校验失败',
        description: err instanceof Error ? err.message : '请检查网络与令牌权限',
        variant: 'error',
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleSelectRepoFullName = async (fullName: string) => {
    const picked = userRepos.find((r) => r.full_name === fullName);
    if (!picked) return;
    setOwner(picked.owner.login);
    setRepo(picked.name);
    setBranch(picked.default_branch || 'main');
    setIsPrivateRepo(picked.private);
    try {
      const repoBranches = await listRepoBranches(
        token,
        picked.owner.login,
        picked.name,
      );
      setBranches(repoBranches);
    } catch {
      setBranches([]);
    }
  };

  const handleCreateNewRepo = async () => {
    if (!token.trim() || !newRepoName.trim()) return;
    setCreatingRepo(true);
    try {
      const created = await createGithubRepo(token, {
        name: newRepoName,
        description: 'PrismHub 云端图床存储仓库',
        isPrivate: newRepoPrivate,
      });
      setUserRepos((prev) => [created, ...prev]);
      setOwner(created.owner.login);
      setRepo(created.name);
      setBranch(created.default_branch || 'main');
      setIsPrivateRepo(created.private);
      setShowCreateRepo(false);
      pushToast({
        title: `已成功创建仓库 ${created.full_name}`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: '创建仓库失败',
        description: err instanceof Error ? err.message : '请确认 Token 具备 repo 权限',
        variant: 'error',
      });
    } finally {
      setCreatingRepo(false);
    }
  };

  const handleSaveAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim() || !owner.trim() || !repo.trim() || !branch.trim()) {
      pushToast({
        title: '请完整填写 Token、Owner、仓库名与分支',
        variant: 'warning',
      });
      return;
    }

    setSaving(true);
    try {
      const repoMeta = await getRepoInfo(token, owner.trim(), repo.trim());
      const profileToSave: GithubProfile = {
        id: editingId || `profile-${Date.now()}`,
        name: aliasName.trim() || `${owner.trim()}/${repo.trim()}`,
        token: token.trim(),
        owner: owner.trim(),
        repo: repo.trim(),
        branch: branch.trim(),
        baseDir: baseDir.trim().replace(/^\/+|\/+$/g, ''),
        isPrivate: repoMeta.private,
        avatarUrl: repoMeta.owner.avatar_url,
        commitTemplate:
          commitTemplate.trim() || 'chore(picbed): upload {{filename}}',
        conflictStrategy,
      };

      upsertProfile(profileToSave, true);
      const syncRes = await syncFromGithub(
        profileToSave,
        restrictSyncToBaseDir,
      );
      pushToast({
        title: `已连接 ${profileToSave.owner}/${profileToSave.repo}`,
        description: `成功同步 ${syncRes.count} 张仓库图片资产`,
        variant: 'success',
      });
      onClose();
    } catch (err) {
      pushToast({
        title: '验证或同步仓库失败',
        description:
          err instanceof Error
            ? err.message
            : '请确认仓库存在且 Token 拥有 Contents 读写权限',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={styles.modalOverlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="图床仓库与全局设置"
    >
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>
              图床仓库连接与全局工作流配置
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              所有配置与访问令牌仅保存在您的本地浏览器，绝不经过任何第三方服务器
            </div>
          </div>
          <button
            type="button"
            className="btn btn-icon btn-sm"
            onClick={onClose}
            aria-label="关闭设置窗口"
          >
            <X size={16} />
          </button>
        </div>

        <div className={styles.tabBar} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'github'}
            className={clsx(
              styles.tabBtn,
              tab === 'github' && styles.tabBtnActive,
            )}
            onClick={() => setTab('github')}
          >
            <FolderGit2 size={15} />
            GitHub 存储仓库
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'cdn'}
            className={clsx(styles.tabBtn, tab === 'cdn' && styles.tabBtnActive)}
            onClick={() => setTab('cdn')}
          >
            <Globe size={15} />
            CDN 加速与域名模板
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pipeline'}
            className={clsx(
              styles.tabBtn,
              tab === 'pipeline' && styles.tabBtnActive,
            )}
            onClick={() => setTab('pipeline')}
          >
            <Sliders size={15} />
            压缩与水印策略
          </button>
        </div>

        {tab === 'github' && (
          <form onSubmit={handleSaveAndSync} style={{ display: 'contents' }}>
            <div className={styles.modalBody}>
              {/* Saved Profiles Bar */}
              {profiles.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    已保存档案：
                  </span>
                  {profiles.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={clsx(
                        'btn btn-sm',
                        editingId === p.id && 'btn-soft',
                      )}
                      onClick={() => loadProfileIntoForm(p)}
                    >
                      {p.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => loadProfileIntoForm(null)}
                  >
                    <Plus size={13} />
                    新增档案
                  </button>
                </div>
              )}

              {/* Token Input + Verify */}
              <div className={styles.fieldGroup}>
                <div className={styles.fieldLabel}>
                  <span>GitHub Personal Access Token (PAT) *</span>
                  <a
                    href="https://github.com/settings/tokens/new?description=PrismHub-PicBed&scopes=repo"
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      fontSize: 12,
                      color: 'var(--accent-text)',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontWeight: 600,
                    }}
                  >
                    <span>点此前往 GitHub 一键生成令牌（已自动勾选权限）</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <input
                      type={showToken ? 'text' : 'password'}
                      className="input-field"
                      style={{ paddingRight: 36 }}
                      placeholder="ghp_xxxxxxxxxxxxxxxxxxxx 或 github_pat_..."
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken((v) => !v)}
                      style={{
                        position: 'absolute',
                        right: 8,
                        top: 8,
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                      }}
                      aria-label={showToken ? '隐藏令牌' : '显示令牌'}
                    >
                      {showToken ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>

                  <button
                    type="button"
                    className="btn btn-soft"
                    disabled={verifying}
                    onClick={() => void handleVerifyToken()}
                  >
                    {verifying ? (
                      <Loader2 size={14} className="spin-icon" />
                    ) : (
                      <CheckCircle2 size={14} />
                    )}
                    {verifying ? '验证中...' : '验证令牌并读取仓库'}
                  </button>
                </div>
              </div>

              {verifiedUser && (
                <div className={styles.userBanner}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img
                      src={verifiedUser.avatar_url}
                      alt={verifiedUser.login}
                      style={{ width: 32, height: 32, borderRadius: '50%' }}
                    />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>
                        已连接 GitHub 账号：{verifiedUser.name || verifiedUser.login}{' '}
                        (@{verifiedUser.login})
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        可在下方直接下拉选择已有仓库，或一键新建图床仓库
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setShowCreateRepo((v) => !v)}
                  >
                    <Plus size={13} />
                    新建仓库
                  </button>
                </div>
              )}

              {showCreateRepo && (
                <div
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--border-accent)',
                    background: 'var(--bg-surface)',
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <input
                    type="text"
                    className="input-field"
                    style={{ flex: 1, minWidth: 180 }}
                    placeholder="新仓库名称，例如 picbed-cdn"
                    value={newRepoName}
                    onChange={(e) => setNewRepoName(e.target.value)}
                  />
                  <label className="ui-switch-label">
                    <input
                      type="checkbox"
                      className="ui-switch-input"
                      checked={newRepoPrivate}
                      onChange={(e) => setNewRepoPrivate(e.target.checked)}
                    />
                    <span className="ui-switch-track">
                      <span className="ui-switch-thumb" />
                    </span>
                    <span>设为私有仓库</span>
                  </label>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={creatingRepo}
                    onClick={() => void handleCreateNewRepo()}
                  >
                    {creatingRepo ? '创建中...' : '立即创建'}
                  </button>
                </div>
              )}

              {userRepos.length > 0 && (
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>快速选择名下仓库</label>
                  <select
                    className="select-field"
                    value={owner && repo ? `${owner}/${repo}` : ''}
                    onChange={(e) => void handleSelectRepoFullName(e.target.value)}
                  >
                    <option value="">-- 请选择要作为图床的 GitHub 仓库 --</option>
                    {userRepos.map((r) => (
                      <option key={r.id} value={r.full_name}>
                        {r.full_name} {r.private ? '🔒 (私有)' : '🌐 (公开)'} · 默认分支{' '}
                        {r.default_branch}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className={styles.formGrid}>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>仓库拥有者 (Owner) *</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="如 octocat"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    required
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>仓库名称 (Repo) *</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="如 blog-images"
                    value={repo}
                    onChange={(e) => setRepo(e.target.value)}
                    required
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>目标分支 (Branch) *</label>
                  {branches.length > 0 ? (
                    <select
                      className="select-field"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                    >
                      {branches.map((b) => (
                        <option key={b.name} value={b.name}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      className="input-field"
                      placeholder="main"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      required
                    />
                  )}
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>基础根目录 (可选)</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="如 images（留空则直接存仓库根目录）"
                    value={baseDir}
                    onChange={(e) => setBaseDir(e.target.value)}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>配置备注别名</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="如 个人技术博客图床"
                    value={aliasName}
                    onChange={(e) => setAliasName(e.target.value)}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>同名文件冲突策略</label>
                  <select
                    className="select-field"
                    value={conflictStrategy}
                    onChange={(e) =>
                      setConflictStrategy(e.target.value as ConflictStrategy)
                    }
                  >
                    <option value="rename">自动追加随机后缀保留双份（安全）</option>
                    <option value="overwrite">覆盖更新同名文件</option>
                  </select>
                </div>
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Git Commit 提交信息模板</label>
                <input
                  type="text"
                  className="input-field"
                  value={commitTemplate}
                  onChange={(e) => setCommitTemplate(e.target.value)}
                />
                <span className={styles.fieldHint}>
                  支持 <code>{'{{filename}}'}</code> 变量；若使用公开仓库配合 jsDelivr CDN，无需额外配置即可全球高速访问{isPrivateRepo ? '（当前为私有仓库，系统将自动启用 Token 鉴权流预览）' : ''}。
                </span>
              </div>

              <label className="ui-switch-label">
                <input
                  type="checkbox"
                  className="ui-switch-input"
                  checked={restrictSyncToBaseDir}
                  onChange={(e) => setRestrictSyncToBaseDir(e.target.checked)}
                />
                <span className="ui-switch-track">
                  <span className="ui-switch-thumb" />
                </span>
                <span>
                  同步仓库目录树时仅扫描「基础根目录」下的图片（适合与博客源码混放的仓库）
                </span>
              </label>
            </div>

            <div className={styles.modalFooter}>
              <div>
                {profiles.some((p) => p.id === editingId) && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      removeProfile(editingId);
                      loadProfileIntoForm(null);
                      pushToast({ title: '已移除该仓库配置档案', variant: 'info' });
                    }}
                  >
                    <Trash2 size={13} />
                    删除此档案
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn" onClick={onClose}>
                  取消
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 size={15} className="spin-icon" />
                  ) : (
                    <Save size={15} />
                  )}
                  {saving ? '正在验证并同步...' : '保存并同步 GitHub 仓库'}
                </button>
              </div>
            </div>
          </form>
        )}

        {tab === 'cdn' && (
          <>
            <div className={styles.modalBody}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {CDN_PRESETS.map((preset) => {
                  const previewExample = buildCdnUrl(
                    {
                      name: 'hero.webp',
                      owner: owner || 'octocat',
                      repo: repo || 'picbed',
                      branch: branch || 'main',
                      path: 'images/2026/12/hero.webp',
                    },
                    preset.id,
                    customCdnTemplate,
                  );

                  return (
                    <div
                      key={preset.id}
                      className={clsx(
                        styles.cdnOptionCard,
                        cdnProvider === preset.id && styles.cdnOptionActive,
                      )}
                      onClick={() => setCdnProvider(preset.id)}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <strong>{preset.label}</strong>
                        <span
                          style={{
                            fontSize: 11,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: 'var(--bg-input)',
                          }}
                        >
                          {preset.badge}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {preset.description}
                      </div>
                      <code
                        style={{
                          fontSize: 11.5,
                          color: 'var(--accent-cyan)',
                          wordBreak: 'break-all',
                        }}
                      >
                        {previewExample}
                      </code>
                    </div>
                  );
                })}
              </div>

              {cdnProvider === 'custom' && (
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>自定义加速域名模板</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="https://img.yourdomain.com/{path}"
                    value={customCdnTemplate}
                    onChange={(e) => setCustomCdnTemplate(e.target.value)}
                  />
                  <span className={styles.fieldHint}>
                    可用变量：<code>{'{owner}'}</code>、<code>{'{repo}'}</code>、
                    <code>{'{branch}'}</code>、<code>{'{path}'}</code>
                  </span>
                </div>
              )}
            </div>
            <div className={styles.modalFooter}>
              <span />
              <button type="button" className="btn btn-primary" onClick={onClose}>
                完成设置
              </button>
            </div>
          </>
        )}

        {tab === 'pipeline' && (
          <>
            <div className={styles.modalBody}>
              <div className={styles.formGrid}>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>动态归档子目录模板</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="{year}/{month}"
                    value={pipeline.targetSubDir}
                    onChange={(e) =>
                      updatePipeline({ targetSubDir: e.target.value })
                    }
                  />
                  <span className={styles.fieldHint}>
                    支持 <code>{'{year}'}</code>、<code>{'{month}'}</code>、
                    <code>{'{day}'}</code> 动态日期占位符
                  </span>
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>默认文件命名策略</label>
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

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>文件名前缀 (可选)</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="如 blog"
                    value={pipeline.customPrefix}
                    onChange={(e) =>
                      updatePipeline({ customPrefix: e.target.value })
                    }
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>最长边分辨率上限</label>
                  <select
                    className="select-field"
                    value={pipeline.maxDimension}
                    onChange={(e) =>
                      updatePipeline({ maxDimension: Number(e.target.value) })
                    }
                  >
                    <option value={0}>不限制（保持原图像素）</option>
                    <option value={2560}>最长边 2560px（2K 超清推荐）</option>
                    <option value={1920}>最长边 1920px（1080P 博客高清）</option>
                    <option value={1280}>最长边 1280px（轻量网页配图）</option>
                  </select>
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>输出图像格式</label>
                  <select
                    className="select-field"
                    value={pipeline.outputFormat}
                    onChange={(e) =>
                      updatePipeline({
                        outputFormat: e.target.value as OutputFormat,
                      })
                    }
                  >
                    {OUTPUT_FORMAT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>
                    <span>压缩画质</span>
                    <strong>{Math.round(pipeline.quality * 100)}%</strong>
                  </label>
                  <input
                    type="range"
                    className="ui-range"
                    min={30}
                    max={100}
                    step={2}
                    value={Math.round(pipeline.quality * 100)}
                    onChange={(e) =>
                      updatePipeline({ quality: Number(e.target.value) / 100 })
                    }
                    style={{ width: '100%', marginTop: 10 }}
                  />
                </div>
              </div>

              <div
                style={{
                  padding: 15,
                  borderRadius: 13,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <label className="ui-switch-label" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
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
                  <span>启用上传前自动嵌入版权文字水印</span>
                </label>

                {pipeline.watermarkEnabled && (
                  <div className={styles.formGrid}>
                    <div className={styles.fieldGroup}>
                      <label className={styles.fieldLabel}>水印文案</label>
                      <input
                        type="text"
                        className="input-field"
                        value={pipeline.watermarkText}
                        onChange={(e) =>
                          updatePipeline({ watermarkText: e.target.value })
                        }
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label className={styles.fieldLabel}>水印位置</label>
                      <select
                        className="select-field"
                        value={pipeline.watermarkPosition}
                        onChange={(e) =>
                          updatePipeline({
                            watermarkPosition: e.target
                              .value as WatermarkPosition,
                          })
                        }
                      >
                        <option value="bottom-right">右下角胶囊</option>
                        <option value="bottom-left">左下角胶囊</option>
                        <option value="center">画面居中</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className={styles.modalFooter}>
              <span />
              <button type="button" className="btn btn-primary" onClick={onClose}>
                完成设置
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
