import prisma from "~/db.server";

export async function recordAnalyticsEvent(
  bundleId: string,
  event: "view" | "addToCart" | "purchase",
  revenue = 0,
) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const existing = await prisma.bundleAnalytics.findFirst({
    where: {
      bundleId,
      date: { gte: today },
    },
  });

  const increment = {
    views: event === "view" ? 1 : 0,
    addToCarts: event === "addToCart" ? 1 : 0,
    purchases: event === "purchase" ? 1 : 0,
    revenue: event === "purchase" ? revenue : 0,
  };

  if (existing) {
    return prisma.bundleAnalytics.update({
      where: { id: existing.id },
      data: {
        views: { increment: increment.views },
        addToCarts: { increment: increment.addToCarts },
        purchases: { increment: increment.purchases },
        revenue: { increment: increment.revenue },
      },
    });
  }

  return prisma.bundleAnalytics.create({
    data: {
      bundleId,
      date: today,
      ...increment,
    },
  });
}

export async function getAnalyticsForBundle(
  bundleId: string,
  days = 30,
) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  return prisma.bundleAnalytics.findMany({
    where: { bundleId, date: { gte: since } },
    orderBy: { date: "asc" },
  });
}

export async function getAnalyticsForShop(shopId: string, days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  return prisma.bundleAnalytics.findMany({
    where: {
      bundle: { shopId },
      date: { gte: since },
    },
    include: { bundle: { select: { name: true, type: true } } },
    orderBy: { date: "asc" },
  });
}
