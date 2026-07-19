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
        <s-layout columns="1-1-1-1-1" gap="base">
          <StatCard title="Total Views" value={bundleStats.reduce((s: number, b: any) => s + b.views, 0)} />
          <StatCard title="Add to Carts" value={bundleStats.reduce((s: number, b: any) => s + b.addToCarts, 0)} />
          <StatCard title="Purchases" value={stats.bundleOrders} />
          <StatCard title="Revenue" value={formatCurrency(stats.revenueGenerated)} />
          <StatCard title="Conversion Rate" value={formatPercentage(stats.conversionRate)} />
        </s-layout>
      </s-section>

      {/* Per-bundle breakdown */}
      <s-section heading="Bundle Performance">
        {bundleStats.length === 0 ? (
          <s-empty-state heading="No analytics data yet">
            <s-paragraph>
              Analytics will appear here once customers start viewing and
              purchasing bundles.
            </s-paragraph>
          </s-empty-state>
        ) : (
          <s-index-table
            resource-name={{ singular: "bundle", plural: "bundles" }}
            item-count={bundleStats.length}
            headings={[
              { title: "Bundle" },
              { title: "Views" },
              { title: "Add to Carts" },
              { title: "Purchases" },
              { title: "Revenue" },
              { title: "Conv. Rate" },
            ]}
          >
            {bundleStats.map((row: any) => (
              <s-index-table-row key={row.bundleId} id={row.bundleId}>
                <s-index-table-cell>
                  <s-stack direction="block" gap="none">
                    <s-text variant="headingSm">{row.bundleName}</s-text>
                    <s-text tone="subdued" variant="bodySm">
                      {row.bundleType.replace(/_/g, " ")}
                    </s-text>
                  </s-stack>
                </s-index-table-cell>
                <s-index-table-cell>{row.views}</s-index-table-cell>
                <s-index-table-cell>{row.addToCarts}</s-index-table-cell>
                <s-index-table-cell>{row.purchases}</s-index-table-cell>
                <s-index-table-cell>
                  {formatCurrency(row.revenue)}
                </s-index-table-cell>
                <s-index-table-cell>
                  {row.views > 0
                    ? formatPercentage(
                        Math.round((row.purchases / row.views) * 100 * 10) / 10,
                      )
                    : "—"}
                </s-index-table-cell>
              </s-index-table-row>
            ))}
          </s-index-table>
        )}
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
