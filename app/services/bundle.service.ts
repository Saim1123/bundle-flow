import * as bundleRepo from "~/repositories/bundle.repository";
import * as shopRepo from "~/repositories/shop.repository";
import { NotFoundError, ValidationError } from "~/lib/errors";
import { fetchProductsByIds } from "./shopify-product.service";
import type { BundleType, BundleStatus, DiscountType } from "~/types";
import type { CreateBundleInput } from "~/repositories/bundle.repository";

// ─── Public API ───────────────────────────────────────────────────────────────

export async function listBundles(
  shopDomain: string,
  filters: bundleRepo.BundleListFilters = {},
) {
  const shop = await shopRepo.findOrCreateShop(shopDomain);
  return bundleRepo.findBundlesByShop(shop.id, filters);
}

export async function getBundle(shopDomain: string, bundleId: string) {
  const shop = await shopRepo.findOrCreateShop(shopDomain);
  const bundle = await bundleRepo.findBundleById(bundleId, shop.id);
  if (!bundle) throw new NotFoundError("Bundle", bundleId);
  return bundle;
}

export async function createBundle(
  shopDomain: string,
  input: Omit<CreateBundleInput, "shopId">,
) {
  validateBundleInput(input);
  const shop = await shopRepo.findOrCreateShop(shopDomain);
  return bundleRepo.createBundle({ ...input, shopId: shop.id });
}

export async function updateBundle(
  shopDomain: string,
  bundleId: string,
  input: bundleRepo.UpdateBundleInput,
) {
  const shop = await shopRepo.findOrCreateShop(shopDomain);
  const existing = await bundleRepo.findBundleById(bundleId, shop.id);
  if (!existing) throw new NotFoundError("Bundle", bundleId);
  return bundleRepo.updateBundle(bundleId, shop.id, input);
}

export async function deleteBundle(shopDomain: string, bundleId: string) {
  const shop = await shopRepo.findOrCreateShop(shopDomain);
  const existing = await bundleRepo.findBundleById(bundleId, shop.id);
  if (!existing) throw new NotFoundError("Bundle", bundleId);
  return bundleRepo.deleteBundle(bundleId, shop.id);
}

export async function archiveBundle(shopDomain: string, bundleId: string) {
  const shop = await shopRepo.findOrCreateShop(shopDomain);
  return bundleRepo.archiveBundle(bundleId, shop.id);
}

export async function duplicateBundle(shopDomain: string, bundleId: string) {
  const shop = await shopRepo.findOrCreateShop(shopDomain);
  return bundleRepo.duplicateBundle(bundleId, shop.id);
}

export async function getDashboardStats(shopDomain: string) {
  const shop = await shopRepo.findOrCreateShop(shopDomain);
  return bundleRepo.getBundleStats(shop.id);
}

/**
 * Enriches a bundle's items with live Shopify product data.
 * This ensures we never store stale product info.
 */
export async function enrichBundleWithProductData(
  bundle: Awaited<ReturnType<typeof bundleRepo.findBundleById>>,
  admin: any,
) {
  if (!bundle) return null;

  const productIds = [
    ...new Set(bundle.items.map((item) => item.productId)),
  ];

  const productMap = await fetchProductsByIds(admin, productIds);

  const enrichedItems = bundle.items.map((item) => {
    const product = productMap.get(item.productId);
    return {
      ...item,
      product: product ?? null,
      variant:
        product?.variants?.edges?.find(
          (e: any) => e.node.id === item.variantId,
        )?.node ?? null,
    };
  });

  return { ...bundle, enrichedItems };
}

// ─── Validation ───────────────────────────────────────────────────────────────

function validateBundleInput(
  input: Omit<CreateBundleInput, "shopId">,
): void {
  if (!input.name?.trim()) {
    throw new ValidationError("Bundle name is required");
  }
  if (!input.type) {
    throw new ValidationError("Bundle type is required");
  }
  if (
    input.type !== "VOLUME" &&
    input.type !== "MIX_AND_MATCH" &&
    input.items.length === 0
  ) {
    throw new ValidationError("At least one product is required");
  }
}
