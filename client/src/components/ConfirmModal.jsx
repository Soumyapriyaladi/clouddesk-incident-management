import { useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
  children
}) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) {
        onCancel();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="cd-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cd-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div className="cd-modal">
        <div className="cd-modal-header">
          <div className="cd-modal-title-row">
            {variant === 'danger' && (
              <span className="cd-modal-icon danger">
                <AlertTriangle size={20} />
              </span>
            )}
            <h3 id="cd-modal-title">{title}</h3>
          </div>
          <button
            type="button"
            className="cd-modal-close"
            aria-label="Close modal"
            disabled={loading}
            onClick={onCancel}
          >
            <X size={18} />
          </button>
        </div>

        <div className="cd-modal-body">
          {message && <p>{message}</p>}
          {children}
        </div>

        <div className="cd-modal-footer">
          <button
            type="button"
            className="btn-secondary"
            disabled={loading}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          {onConfirm && (
            <button
              type="button"
              className={variant === 'danger' ? 'btn-danger' : 'btn-primary'}
              disabled={loading}
              onClick={onConfirm}
            >
              {loading ? 'Please wait...' : confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
