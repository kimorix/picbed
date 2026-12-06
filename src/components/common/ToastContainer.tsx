import clsx from 'clsx';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import { useToastStore } from '@/stores/useToastStore';
import styles from './ToastContainer.module.css';

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismissToast = useToastStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className={styles.container} role="region" aria-label="系统通知">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={clsx(styles.toast, styles[toast.variant])}
          role="status"
        >
          <span className={styles.iconWrap}>
            {toast.variant === 'success' && <CheckCircle2 size={18} />}
            {toast.variant === 'error' && <XCircle size={18} />}
            {toast.variant === 'warning' && <AlertTriangle size={18} />}
            {toast.variant === 'info' && <Info size={18} />}
          </span>
          <div className={styles.body}>
            <div className={styles.title}>{toast.title}</div>
            {toast.description && (
              <div className={styles.desc}>{toast.description}</div>
            )}
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={() => dismissToast(toast.id)}
            aria-label="关闭通知"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
