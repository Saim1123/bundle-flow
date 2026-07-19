import type { BundleStatus } from "~/types";
import { BUNDLE_STATUS_LABELS } from "~/lib/constants";

interface StatusBadgeProps {
  status: BundleStatus;
}

const STATUS_TONE: Record<BundleStatus, string> = {
  ACTIVE: "success",
  INACTIVE: "attention",
  ARCHIVED: "subdued",
  DRAFT: "info",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <s-badge tone={STATUS_TONE[status]}>
      {BUNDLE_STATUS_LABELS[status]}
    </s-badge>
  );
}
