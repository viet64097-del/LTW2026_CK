import React, { useEffect, useId, useRef } from 'react';

export default function ActionDialog({
  title,
  children,
  confirmLabel,
  onConfirm,
  cancelLabel,
  onClose,
  busy = false,
  busyLabel = 'Đang xử lý…',
  confirmDisabled = false,
  error,
  destructive = false
}) {
  const dialogRef = useRef(null);
  const initialFocus = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const previouslyFocused = document.activeElement;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    initialFocus.current?.focus();

    return () => {
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus();
    };
  }, []);

  const dismiss = () => {
    if (!busy) (onClose || onConfirm)();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-modal="true"
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      style={styles.dialog}
    >
      <h2 id={titleId} style={styles.title}>{title}</h2>
      <div id={descriptionId} style={styles.message}>{children}</div>
      {error && <p role="alert" style={styles.error}>{error}</p>}
      <div style={styles.actions}>
        {cancelLabel && (
          <button
            ref={initialFocus}
            type="button"
            onClick={dismiss}
            disabled={busy}
            style={{ ...styles.button, ...styles.cancelButton }}
          >
            {cancelLabel}
          </button>
        )}
        <button
          ref={cancelLabel ? null : initialFocus}
          type="button"
          onClick={onConfirm}
          disabled={busy || confirmDisabled}
          style={{ ...styles.button, ...styles.confirmButton, backgroundColor: destructive ? '#b91c1c' : '#ea580c' }}
        >
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

const styles = {
  dialog: {
    position: 'fixed',
    inset: 0,
    width: 'min(440px, calc(100% - 32px))',
    height: 'fit-content',
    maxHeight: 'calc(100% - 32px)',
    boxSizing: 'border-box',
    margin: 'auto',
    border: '1px solid #e5e7eb',
    borderRadius: 14,
    padding: 24,
    backgroundColor: '#fff',
    color: '#111827',
    boxShadow: '0 16px 48px #11182733'
  },
  title: { margin: '0 0 10px', fontSize: 21 },
  message: { color: '#374151', lineHeight: 1.5 },
  error: { color: '#b91c1c' },
  actions: { display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20 },
  button: { borderRadius: 8, padding: '9px 14px', fontWeight: 600, cursor: 'pointer' },
  cancelButton: { border: '1px solid #d1d5db', backgroundColor: '#fff', color: '#374151' },
  confirmButton: { border: '1px solid transparent', color: '#fff' }
};
