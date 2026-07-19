import prisma from "~/db.server";
import type {
  Bundle,
  BundleItem,
  BundleCollection,
  Prisma,
} from "@prisma/client";
import { ITEMS_PER_PAGE } from "~/lib/constants";

export type BundleWithRelations = Bundle & {
  items: BundleItem[];
  collections: BundleCollection[];
  discount: {
    id: string;
    bundleId: string;
    type: string;
    value: number;
    createdAt: Date;
    updatedAt: Date;
  } | null;
};

export type BundleListFilters = {
  search?: string;
  type?: string;
  status?: string;
  page?: number;
  sortKey?: string;
  sortDirection?: "asc" | "desc";
};

export async function findBundlesByShop(
  shopId: string,
  filters: BundleListFilters = {},
): Promise<{ bundles: BundleWithRelations[]; total: number }> {
  const {
    search,
    type,
    status,
    page = 1,
    sortKey = "createdAt",
    sortDirection = "desc",
  } = filters;

  const where: Prisma.BundleWhereInput = {
    shopId,
    ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
    ...(type ? { type: type as Bundle["type"] } : {}),
    ...(status ? { status: status as Bundle["status"] } : {}),
  };

  const [bundles, total] = await prisma.$transaction([
    prisma.bundle.findMany({
      where,
      include: { items: true, collections: true, discount: true },
      orderBy: { [sortKey]: sortDirection },
      skip: (page - 1) * ITEMS_PER_PAGE,
      take: ITEMS_PER_PAGE,
    }),
    prisma.bundle.count({ where }),
  ]);

  return { bundles: bundles as BundleWithRelations[], total };
}

export async function findBundleById(
  id: string,
  shopId: string,
): Promise<BundleWithRelations | null> {
  return prisma.bundle.findFirst({
    where: { id, shopId },
    include: { items: true, collections: true, discount: true },
  }) as Promise<BundleWithRelations | null>;
}

export type CreateBundleInput = {
  shopId: string;
  name: string;
  description?: string | null;
  type: Bundle["type"];
  status: Bundle["status"];
  config: Prisma.InputJsonValue;
  coverImageUrl?: string | null;
  items: {
    productId: string;
    variantId?: string | null;
    quantity: number;
    position: number;
    isReward?: boolean;
  }[];
  collections: {
    collectionId: string;
    position: number;
  }[];
  discount?: {
    type: string;
    value: number;
  } | null;
};

export async function createBundle(
  input: CreateBundleInput,
): Promise<BundleWithRelations> {
  const { items, collections, discount, ...bundleData } = input;

  return prisma.$transaction(async (tx) => {
    const bundle = await tx.bundle.create({
      data: {
        ...bundleData,
        items: {
          create: items.map((item) => ({
            ...item,
            isReward: item.isReward ?? false,
          })),
        },
        collections: {
          create: collections,
        },
        ...(discount
          ? {
              discount: {
                create: {
                  type: discount.type as any,
                  value: discount.value,
                },
              },
            }
          : {}),
        ...(bundleData.status === "ACTIVE"
          ? { publishedAt: new Date() }
          : {}),
      },
      include: { items: true, collections: true, discount: true },
    });
    return bundle as BundleWithRelations;
  });
}

export type UpdateBundleInput = Partial<Omit<CreateBundleInput, "shopId">>;

export async function updateBundle(
  id: string,
  shopId: string,
  input: UpdateBundleInput,
): Promise<BundleWithRelations> {
  const { items, collections, discount, ...bundleData } = input;

  return prisma.$transaction(async (tx) => {
    // Replace items if provided
    if (items !== undefined) {
      await tx.bundleItem.deleteMany({ where: { bundleId: id } });
    }
    if (collections !== undefined) {
      await tx.bundleCollection.deleteMany({ where: { bundleId: id } });
    }

    const bundle = await tx.bundle.update({
      where: { id, shopId },
      data: {
        ...(bundleData as Prisma.BundleUpdateInput),
        ...(items !== undefined
          ? {
              items: {
                create: items.map((item) => ({
                  ...item,
                  isReward: item.isReward ?? false,
                })),
              },
            }
          : {}),
        ...(collections !== undefined
          ? { collections: { create: collections } }
          : {}),
        ...(discount !== undefined
          ? {
              discount: {
                upsert: {
                  create: { type: discount!.type as any, value: discount!.value },
                  update: { type: discount!.type as any, value: discount!.value },
                },
              },
            }
          : {}),
        ...(bundleData.status === "ACTIVE" ? { publishedAt: new Date() } : {}),
      },
      include: { items: true, collections: true, discount: true },
    });
    return bundle as BundleWithRelations;
  });
}

export async function deleteBundle(
  id: string,
  shopId: string,
): Promise<void> {
  await prisma.bundle.delete({ where: { id, shopId } });
}

export async function archiveBundle(
  id: string,
  shopId: string,
): Promise<BundleWithRelations> {
  return prisma.bundle.update({
    where: { id, shopId },
    data: { status: "ARCHIVED" },
    include: { items: true, collections: true, discount: true },
  }) as Promise<BundleWithRelations>;
}

export async function duplicateBundle(
  id: string,
  shopId: string,
): Promise<BundleWithRelations> {
  const original = await findBundleById(id, shopId);
  if (!original) throw new Error("Bundle not found");

  return createBundle({
    shopId,
    name: `${original.name} (Copy)`,
    description: original.description,
    type: original.type,
    status: "DRAFT",
    config: original.config as any,
    coverImageUrl: original.coverImageUrl,
    items: original.items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
      position: item.position,
      isReward: item.isReward,
    })),
    collections: original.collections.map((col) => ({
      collectionId: col.collectionId,
      position: col.position,
    })),
    discount: original.discount
      ? { type: original.discount.type, value: original.discount.value }
      : null,
  });
}

export async function getBundleStats(shopId: string) {
  const [total, active, analytics] = await prisma.$transaction([
    prisma.bundle.count({ where: { shopId } }),
    prisma.bundle.count({ where: { shopId, status: "ACTIVE" } }),
    prisma.bundleAnalytics.aggregate({
      where: { bundle: { shopId } },
      _sum: { revenue: true, purchases: true, addToCarts: true, views: true },
    }),
  ]);

  const revenue = analytics._sum.revenue ?? 0;
  const orders = analytics._sum.purchases ?? 0;
  const carts = analytics._sum.addToCarts ?? 0;
  const views = analytics._sum.views ?? 0;

  return {
    totalBundles: total,
    activeBundles: active,
    revenueGenerated: revenue,
    bundleOrders: orders,
    conversionRate: views > 0 ? Math.round((orders / views) * 100 * 10) / 10 : 0,
  };
}
