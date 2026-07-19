import type { BundleType } from "~/types";

export const BUNDLE_TYPE_LABELS: Record<BundleType, string> = {
  FIXED: "Fixed Bundle",
  MIX_AND_MATCH: "Mix & Match",
  BUY_X_GET_Y: "Buy X Get Y",
  VOLUME: "Volume Bundle",
  FREQUENTLY_BOUGHT_TOGETHER: "Frequently Bought Together",
};

export const BUNDLE_TYPE_DESCRIPTIONS: Record<BundleType, string> = {
  FIXED: "A fixed set of products sold together as a bundle.",
  MIX_AND_MATCH: "Customers choose from a pool of products.",
  BUY_X_GET_Y: "Buy a quantity and get a reward product free or discounted.",
  VOLUME: "Tiered discounts based on quantity purchased.",
  FREQUENTLY_BOUGHT_TOGETHER: "Recommended product combinations customers can add with one click.",
};

export const BUNDLE_STATUS_LABELS = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
  DRAFT: "Draft",
} as const;

export const DISCOUNT_TYPE_LABELS = {
  PERCENTAGE: "Percentage",
  FIXED_AMOUNT: "Fixed Amount",
  FREE: "Free",
} as const;

export const WIZARD_STEPS = [
  { id: 1, title: "Bundle Type", description: "Choose the type of bundle" },
  { id: 2, title: "General Info", description: "Name and description" },
  { id: 3, title: "Products", description: "Select products" },
  { id: 4, title: "Rules", description: "Configure bundle rules" },
  { id: 5, title: "Discount", description: "Set discount" },
  { id: 6, title: "Preview", description: "Review your bundle" },
] as const;

export const ITEMS_PER_PAGE = 20;
