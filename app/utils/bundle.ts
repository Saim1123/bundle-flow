import type {
  BundleType,
  BundleConfig,
  FixedBundleConfig,
  MixMatchBundleConfig,
  BuyXGetYBundleConfig,
  VolumeBundleConfig,
  FrequentlyBoughtConfig,
} from "~/types";

export function getDefaultConfig(type: BundleType): BundleConfig {
  switch (type) {
    case "FIXED":
      return { allowQuantityChange: false } satisfies FixedBundleConfig;
    case "MIX_AND_MATCH":
      return {
        minSelections: 2,
        maxSelections: 2,
        allowDuplicates: false,
      } satisfies MixMatchBundleConfig;
    case "BUY_X_GET_Y":
      return {
        buyQuantity: 2,
        getQuantity: 1,
        rewardDiscount: 100,
      } satisfies BuyXGetYBundleConfig;
    case "VOLUME":
      return {
        tiers: [
          { quantity: 1, discount: 5 },
          { quantity: 2, discount: 10 },
          { quantity: 5, discount: 20 },
        ],
      } satisfies VolumeBundleConfig;
    case "FREQUENTLY_BOUGHT_TOGETHER":
      return {
        allowPartialSelection: true,
      } satisfies FrequentlyBoughtConfig;
  }
}

export function getBundleTypeIcon(type: BundleType): string {
  switch (type) {
    case "FIXED":
      return "📦";
    case "MIX_AND_MATCH":
      return "🎯";
    case "BUY_X_GET_Y":
      return "🎁";
    case "VOLUME":
      return "📊";
    case "FREQUENTLY_BOUGHT_TOGETHER":
      return "🛒";
  }
}
