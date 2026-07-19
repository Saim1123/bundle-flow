import { useEffect, useRef } from "react";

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
    <s-modal open={open} heading={title} onHide={onCancel}>
      <s-paragraph>{message}</s-paragraph>
      <s-button
        slot="primary-action"
        variant={destructive ? "primary" : "primary"}
        tone={destructive ? "critical" : undefined}
        onClick={onConfirm}
      >
        {confirmLabel}
      </s-button>
      <s-button slot="secondary-action" onClick={onCancel}>
        {cancelLabel}
      </s-button>
    </s-modal>
  );
}
