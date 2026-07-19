import prisma from "~/db.server";
import type { Settings } from "@prisma/client";

export async function getOrCreateSettings(shopId: string): Promise<Settings> {
  return prisma.settings.upsert({
    where: { shopId },
    update: {},
    create: { shopId },
  });
}

export async function updateSettings(
  shopId: string,
  data: Partial<Omit<Settings, "id" | "shopId" | "createdAt" | "updatedAt">>,
): Promise<Settings> {
  return prisma.settings.upsert({
    where: { shopId },
    update: data,
    create: { shopId, ...data },
  });
}
