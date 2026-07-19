import type { BundleType } from "~/types";
import { BUNDLE_TYPE_LABELS } from "~/lib/constants";

interface BundleTypeBadgeProps {
  type: BundleType;
}

export function BundleTypeBadge({ type }: BundleTypeBadgeProps) {
  return (
    <s-badge tone="info">{BUNDLE_TYPE_LABELS[type]}</s-badge>
  );
}
