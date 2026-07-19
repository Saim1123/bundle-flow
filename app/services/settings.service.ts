import * as shopRepo from "~/repositories/shop.repository";
import * as settingsRepo from "~/repositories/settings.repository";
import type { Settings } from "@prisma/client";

export async function getSettings(shopDomain: string) {
  const shop = await shopRepo.findOrCreateShop(shopDomain);
  return settingsRepo.getOrCreateSettings(shop.id);
}

export async function updateSettings(
  shopDomain: string,
  data: Partial<Omit<Settings, "id" | "shopId" | "createdAt" | "updatedAt">>,
) {
  const shop = await shopRepo.findOrCreateShop(shopDomain);
  return settingsRepo.updateSettings(shop.id, data);
}
