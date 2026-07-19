import type { LoaderFunctionArgs, HeadersFunction } from "react-router";
import { useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";

import { authenticate } from "~/shopify.server";
import { getAnalyticsForShop } from "~/repositories/analytics.repository";
import { getDashboardStats } from "~/services/bundle.service";
import { formatCurrency, formatPercentage } from "~/utils/format";
import { StatCard } from "~/components/ui";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const [analytics, stats] = await Promise.all([
    getAnalyticsForShop(session.shop, 30),
    getDashboardStats(session.shop),
  ]);

  // Aggregate by bundle
  const byBundle = analytics.reduce(
    (acc, row) => {
      const key = row.bundleId;
      if (!acc[key]) {
        acc[key] = {
          bundleId: key,
          bundleName: (row as any).bundle?.name ?? "Unknown",
          bundleType: (row as any).bundle?.type ?? "FIXED",
          views: 0,
          addToCarts: 0,
          purchases: 0,
          revenue: 0,
        };
      }
      acc[key].views += row.views;
      acc[key].addToCarts += row.addToCarts;
      acc[key].purchases += row.purchases;
      acc[key].revenue += row.revenue;
      return acc;
    },
    {} as Record<string, any>,
  );

  return {
    stats,
    bundleStats: Object.values(byBundle).sort((a, b) => b.revenue - a.revenue),
  };
};

export default function AnalyticsPage() {
  const { stats, bundleStats } = useLoaderData<typeof loader>();

  return (
    <s-page heading="Analytics">
      {/* Overview Stats */}
      <s-section heading="Last 30 Days">
        <s-grid gridTemplateColumns="repeat(3, 1fr)" gap="base">
          <s-grid-item>
            <StatCard title="Total Views" value={bundleStats.reduce((s: number, b: any) => s + b.views, 0)} />
          </s-grid-item>
          <s-grid-item>
            <StatCard title="Add to Carts" value={bundleStats.reduce((s: number, b: any) => s + b.addToCarts, 0)} />
          </s-grid-item>
          <s-grid-item>
            <StatCard title="Purchases" value={stats.bundleOrders} />
          </s-grid-item>
          <s-grid-item>
            <StatCard title="Revenue" value={formatCurrency(stats.revenueGenerated)} />
          </s-grid-item>
          <s-grid-item>
            <StatCard title="Conversion Rate" value={formatPercentage(stats.conversionRate)} />
          </s-grid-item>
        </s-grid>
      </s-section>

      {/* Per-bundle breakdown */}
      <s-section heading="Bundle Performance">
        {bundleStats.length === 0 ? (
          <s-section padding="base">
            <s-box
              padding="base"
              background="subdued"
              border="base"
              borderRadius="base"
            >
              <s-stack direction="block" gap="base" alignItems="start">
                <s-heading>No analytics data yet</s-heading>
                <s-paragraph tone="neutral" color="subdued">
                  Analytics will appear here once customers start viewing and
                  purchasing bundles.
                </s-paragraph>
              </s-stack>
            </s-box>
          </s-section>
        ) : (
          <s-table>
            <s-table-header-row>
              <s-table-header listSlot="primary">Bundle</s-table-header>
              <s-table-header format="numeric">Views</s-table-header>
              <s-table-header format="numeric">Add to Carts</s-table-header>
              <s-table-header format="numeric">Purchases</s-table-header>
              <s-table-header format="currency">Revenue</s-table-header>
              <s-table-header format="numeric">Conv. Rate</s-table-header>
            </s-table-header-row>

            <s-table-body>
              {bundleStats.map((row) => (
                <s-table-row key={row.bundleId}>
                  <s-table-cell>{row.bundleName}</s-table-cell>
                  <s-table-cell>{row.views}</s-table-cell>
                  <s-table-cell>{row.addToCarts}</s-table-cell>
                  <s-table-cell>{row.purchases}</s-table-cell>
                  <s-table-cell>{formatCurrency(row.revenue)}</s-table-cell>
                  <s-table-cell>
                    {row.views > 0
                      ? formatPercentage((row.purchases / row.views) * 100)
                      : "—"}
                  </s-table-cell>
                </s-table-row>
              ))}
            </s-table-body>
          </s-table>
        )}
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
