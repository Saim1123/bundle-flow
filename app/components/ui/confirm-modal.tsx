interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onCancel}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          zIndex: 9998,
        }}
      />

      {/* Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          zIndex: 9999,
          background: "var(--p-color-bg-surface, #fff)",
          borderRadius: "var(--p-border-radius-300, 12px)",
          boxShadow: "var(--p-shadow-600, 0 8px 32px rgba(0,0,0,0.2))",
          padding: "24px",
          minWidth: "400px",
          maxWidth: "560px",
          width: "90vw",
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: "16px" }}>
          <p
            id="confirm-modal-title"
            style={{
              margin: 0,
              fontSize: "16px",
              fontWeight: 650,
              color: "var(--p-color-text, #303030)",
            }}
          >
            {title}
          </p>
        </div>

        {/* Body */}
        <div style={{ marginBottom: "24px" }}>
          <p style={{ margin: 0, color: "var(--p-color-text-secondary, #616161)", fontSize: "14px" }}>
            {message}
          </p>
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
          <s-button onClick={onCancel}>{cancelLabel}</s-button>
          <s-button
            variant="primary"
            tone={destructive ? "critical" : undefined}
            onClick={onConfirm}
          >
            {confirmLabel}
          </s-button>
        </div>
      </div>
    </>
  );
}
