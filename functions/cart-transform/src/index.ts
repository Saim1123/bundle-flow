/**
 * BundleFlow – Shopify Cart Transform Function
 *
 * This function runs on Shopify's server and expands bundle "trigger" items
 * into their component real Shopify product variants.
 *
 * Bundles are stored as metafield data on each variant that belongs to a bundle.
 * The function reads that metafield to determine what to expand.
 *
 * NOTE: This is a server-side Shopify Function written in TypeScript (compiled
 * to Wasm via the Shopify CLI). Deploy it with `shopify app deploy`.
 */

import type {
  RunInput,
  FunctionRunResult,
  CartOperation,
} from "../generated/api";

type BundleItemData = {
  variantId: string;
  quantity: number;
};

export function run(input: RunInput): FunctionRunResult {
  const operations: CartOperation[] = [];

  for (const line of input.cart.lines) {
    // Check if this cart line has a bundle metafield
    const bundleMetafield = line.merchandise.product?.bundleItems;
    if (!bundleMetafield?.value) continue;

    let bundleItems: BundleItemData[];
    try {
      bundleItems = JSON.parse(bundleMetafield.value);
    } catch {
      continue;
    }

    if (!Array.isArray(bundleItems) || bundleItems.length === 0) continue;

    // Expand the bundle: merge each component into the cart
    operations.push({
      expand: {
        cartLineId: line.id,
        expandedCartItems: bundleItems.map((item) => ({
          merchandiseId: item.variantId,
          quantity: item.quantity * line.quantity,
        })),
      },
    });
  }

  return { operations };
}
