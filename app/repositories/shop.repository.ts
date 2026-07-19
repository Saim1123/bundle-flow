import prisma from "~/db.server";
import type { Shop } from "@prisma/client";

export async function findOrCreateShop(shopDomain: string): Promise<Shop> {
  return prisma.shop.upsert({
    where: { shopDomain },
    update: {},
    create: { shopDomain },
  });
}

export async function findShopByDomain(
  shopDomain: string,
): Promise<Shop | null> {
  return prisma.shop.findUnique({ where: { shopDomain } });
}
