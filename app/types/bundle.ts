export type BundleType =
  | "FIXED"
  | "MIX_AND_MATCH"
  | "BUY_X_GET_Y"
  | "VOLUME"
  | "FREQUENTLY_BOUGHT_TOGETHER";

export type BundleStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED" | "DRAFT";
export type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT" | "FREE";

// ─── Bundle-type config shapes ──────────────────────────────────────────────

export interface FixedBundleConfig {
  allowQuantityChange: boolean;
}

export interface MixMatchBundleConfig {
  minSelections: number;
  maxSelections: number;
  allowDuplicates: boolean;
}

export interface BuyXGetYBundleConfig {
  buyQuantity: number;
  getQuantity: number;
  rewardDiscount: number; // 0-100 (percentage); 100 = free
}

export interface VolumeTier {
  quantity: number;
  discount: number; // percentage
}

export interface VolumeBundleConfig {
  tiers: VolumeTier[];
}

export interface FrequentlyBoughtConfig {
  allowPartialSelection: boolean;
}

export type BundleConfig =
  | FixedBundleConfig
  | MixMatchBundleConfig
  | BuyXGetYBundleConfig
  | VolumeBundleConfig
  | FrequentlyBoughtConfig;

// ─── DB / API shapes ─────────────────────────────────────────────────────────

export interface BundleItem {
  id: string;
  bundleId: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  position: number;
  isReward: boolean;
  createdAt: string;
}

export interface BundleCollection {
  id: string;
  bundleId: string;
  collectionId: string;
  position: number;
  createdAt: string;
}

export interface BundleDiscount {
  id: string;
  bundleId: string;
  type: DiscountType;
  value: number;
  createdAt: string;
  updatedAt: string;
}

export interface BundleAnalytics {
  id: string;
  bundleId: string;
  date: string;
  views: number;
  addToCarts: number;
  purchases: number;
  revenue: number;
}

export interface Bundle {
  id: string;
  shopId: string;
  name: string;
  description: string | null;
  type: BundleType;
  status: BundleStatus;
  config: BundleConfig;
  cartTransformId: string | null;
  functionId: string | null;
  coverImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  items: BundleItem[];
  collections: BundleCollection[];
  discount: BundleDiscount | null;
}

// ─── Wizard form state ────────────────────────────────────────────────────────

export interface SelectedBundleImage {
  /** Shopify File GID, e.g. "gid://shopify/MediaImage/123" */
  id: string;
  url: string;
  altText: string;
}

export interface WizardFormState {
  type: BundleType | null;
  name: string;
  description: string;
  status: BundleStatus;
  items: SelectedProduct[];
  collections: SelectedCollection[];
  config: Partial<BundleConfig>;
  discount: {
    type: DiscountType;
    value: number;
  };
  /** Shopify Files image selected for this bundle */
  coverImage: SelectedBundleImage | null;
}

// ─── Shopify resource picker shapes ──────────────────────────────────────────

export interface SelectedProductVariant {
  id: string;
  title: string;
  price: string;
  sku: string | null;
  availableForSale: boolean;
  image?: { url: string; altText?: string } | null;
}

export interface SelectedProduct {
  id: string;
  title: string;
  handle: string;
  featuredImage?: { url: string; altText?: string; originalSrc: string } | null;
  variants: SelectedProductVariant[];
  // Which variant was selected (first by default)
  selectedVariantId?: string;
  quantity: number;
  isReward?: boolean;
}

export interface SelectedCollection {
  id: string;
  title: string;
  handle: string;
  image?: { url: string; altText?: string } | null;
}

// ─── Dashboard stats ──────────────────────────────────────────────────────────

export interface DashboardStats {
  totalBundles: number;
  activeBundles: number;
  revenueGenerated: number;
  bundleOrders: number;
  conversionRate: number;
}
