import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Check, Palette } from 'lucide-react';
import {
  ACCENT_COLOR_OPTIONS,
  SURFACE_THEME_OPTIONS,
} from '@/constants/themePresets';
import { useConfigStore } from '@/stores/useConfigStore';
import styles from './ThemePickerPopover.module.css';

export function ThemePickerPopover() {
  const theme = useConfigStore((s) => s.theme);
  const setTheme = useConfigStore((s) => s.setTheme);
  const accentColor = useConfigStore((s) => s.accentColor);
  const setAccentColor = useConfigStore((s) => s.setAccentColor);

  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const currentSurface =
    SURFACE_THEME_OPTIONS.find((t) => t.id === theme) ||
    SURFACE_THEME_OPTIONS[0];
  const currentAccent =
    ACCENT_COLOR_OPTIONS.find((a) => a.id === accentColor) ||
    ACCENT_COLOR_OPTIONS[0];

  return (
    <div className={styles.wrapper} ref={wrapRef}>
      <button
        type="button"
        className={styles.triggerBtn}
        onClick={() => setOpen((v) => !v)}
        aria-label="切换外观主题与强调色"
        title="切换画廊空间底色与主题强调色"
      >
        <Palette size={14} />
        <span>{currentSurface.label}</span>
        <span className={styles.dualDot}>
          <span
            className={styles.surfaceDot}
            style={{ backgroundColor: currentSurface.canvasHex }}
          />
          <span
            className={styles.accentDot}
            style={{ backgroundColor: currentAccent.swatchHex }}
          />
        </span>
      </button>

      {open && (
        <div className={styles.popover} role="dialog" aria-label="外观与主题配色选择">
          <div>
            <div className={styles.groupLabel}>空间底色质感（5 套高阶主题）</div>
            <div className={styles.themeList}>
              {SURFACE_THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={clsx(
                    styles.themeOption,
                    theme === opt.id && styles.themeOptionActive,
                  )}
                  onClick={() => setTheme(opt.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className={styles.themePreviewCard}>
                      <span
                        style={{
                          width: '45%',
                          height: '100%',
                          backgroundColor: opt.surfaceHex,
                          borderRight: '1px solid rgba(128,128,128,0.18)',
                        }}
                      />
                      <span
                        style={{
                          width: '55%',
                          height: '100%',
                          backgroundColor: opt.canvasHex,
                        }}
                      />
                    </span>
                    <div>
                      <div
                        style={{
                          fontSize: 12.5,
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                        }}
                      >
                        {opt.label}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: 'var(--text-muted)',
                          marginTop: 1,
                        }}
                      >
                        {opt.subtitle}
                      </div>
                    </div>
                  </div>
                  {theme === opt.id && (
                    <Check
                      size={15}
                      style={{ color: 'var(--accent-primary)', flexShrink: 0 }}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className={styles.groupLabel}>主题强调色（6 种克制奢感色）</div>
            <div className={styles.accentGrid}>
              {ACCENT_COLOR_OPTIONS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  className={clsx(
                    styles.accentPill,
                    accentColor === acc.id && styles.accentPillActive,
                  )}
                  onClick={() => setAccentColor(acc.id)}
                >
                  <span
                    className={styles.swatchCircle}
                    style={{ backgroundColor: acc.swatchHex }}
                  />
                  <span>{acc.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
