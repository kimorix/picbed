import { HelpCircle, KeyRound, Keyboard, Rocket, X } from 'lucide-react';
import styles from './SettingsModal.module.css';

interface QuickGuideModalProps {
  open: boolean;
  onClose: () => void;
  onJumpToGithubConfig: () => void;
}

export function QuickGuideModal({
  open,
  onClose,
  onJumpToGithubConfig,
}: QuickGuideModalProps) {
  if (!open) return null;

  return (
    <div
      className={styles.modalOverlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="快速上手与快捷键指南"
    >
      <div
        className={styles.modalCard}
        style={{ width: 640 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <HelpCircle size={19} style={{ color: 'var(--accent-primary)' }} />
            <strong style={{ fontSize: 16 }}>
              PrismHub 星图床 · 30 秒上手与快捷键指南
            </strong>
          </div>
          <button
            type="button"
            className="btn btn-icon btn-sm"
            onClick={onClose}
            aria-label="关闭指南"
          >
            <X size={16} />
          </button>
        </div>

        <div className={styles.modalBody}>
          <div
            style={{
              padding: 16,
              borderRadius: 14,
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              <KeyRound size={16} style={{ color: 'var(--accent-cyan)' }} />
              <span>三步将图片永久保存至您的 GitHub 仓库</span>
            </div>
            <ol
              style={{
                margin: 0,
                paddingLeft: 20,
                fontSize: 13,
                color: 'var(--text-secondary)',
                lineHeight: 1.75,
              }}
            >
              <li>
                登录 GitHub 进入{' '}
                <strong>
                  Settings → Developer settings → Personal access tokens
                </strong>{' '}
                生成令牌（Classic 勾选 <code>repo</code>，或 Fine-grained 勾选目标仓库{' '}
                <code>Contents: Read and write</code>）。
              </li>
              <li>
                点击本工作台「连接 GitHub 仓库」，填入 Token 点击「验证令牌并读取仓库」，即可下拉选择现有仓库或<strong>一键新建图床仓库</strong>。
              </li>
              <li>
                公开仓库推荐搭配顶栏 <strong>jsDelivr 全球加速</strong>，截图后直接按{' '}
                <code>⌘V / Ctrl+V</code> 即可自动转 WebP 压缩上传并复制 Markdown 外链！
              </li>
            </ol>
            <div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onClose();
                  onJumpToGithubConfig();
                }}
              >
                <Rocket size={13} />
                立即前往配置 GitHub 仓库
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              <Keyboard size={16} style={{ color: 'var(--accent-primary)' }} />
              <span>效率快捷键一览</span>
            </div>

            <div className={styles.formGrid}>
              {[
                { key: '⌘V / Ctrl+V', desc: '全页面任意位置直接粘贴剪贴板截图上传' },
                { key: '拖拽文件 / 文件夹', desc: '递归解析目录内所有图片并批量入队' },
                { key: '单击卡片', desc: '打开右侧资产检视面板（多格式复制 / 标签 / 调色板）' },
                { key: '双击卡片', desc: '进入全屏专业灯箱（滚轮缩放 / 拖拽平移 / 旋转镜像）' },
                { key: '← / → 方向键', desc: '在全屏灯箱中快速切换上一张 / 下一张图片' },
                { key: '⌘A / Ctrl+A', desc: '一键全选当前视图下的图片以批量复制或拼图' },
                { key: 'Esc', desc: '逐级关闭全屏灯箱、右侧检视抽屉或清空多选状态' },
                { key: '棋盘格 / 深浅底', desc: '实时检视透明 PNG / SVG 图标边缘细节' },
              ].map((item) => (
                <div
                  key={item.key}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>{item.key}</div>
                  <div
                    style={{
                      fontSize: 11.5,
                      color: 'var(--text-secondary)',
                      marginTop: 3,
                    }}
                  >
                    {item.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            提示：多选 2 张以上图片时，底部会出现「并排拼图 MD」按钮，一键生成博客双栏网格排版
          </span>
          <button type="button" className="btn" onClick={onClose}>
            知道了
          </button>
        </div>
      </div>
    </div>
  );
}
