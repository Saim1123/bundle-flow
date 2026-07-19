import type { LoaderFunctionArgs, HeadersFunction } from "react-router";
import { useLoaderData, useNavigate } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";

import { authenticate } from "~/shopify.server";
import { getDashboardStats } from "~/services/bundle.service";
import { StatCard } from "~/components/ui";
import { formatCurrency, formatPercentage } from "~/utils/format";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const stats = await getDashboardStats(session.shop);
  return { stats };
};

export default function DashboardPage() {
  const { stats } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  return (
    <s-page heading="BundleFlow Dashboard">
      <s-button
        slot="primary-action"
        variant="primary"
        onClick={() => navigate("/app/bundles/new")}
      >
        Create Bundle
      </s-button>

      <s-section heading="Overview">
        <s-grid
          gridTemplateColumns="repeat(3, 1fr)"
          gap="base"
        >
          <s-grid-item>
            <StatCard
              title="Total Bundles"
              value={stats.totalBundles}
              helpText="All bundles across all statuses"
            />
          </s-grid-item>
          <s-grid-item>
            <StatCard
              title="Active Bundles"
              value={stats.activeBundles}
              helpText="Currently live bundles"
            />
          </s-grid-item>
          <StatCard
            title="Revenue Generated"
            value={formatCurrency(stats.revenueGenerated)}
            helpText="From bundle purchases"
          />
          <s-grid-item>
            <StatCard
              title="Bundle Orders"
              value={stats.bundleOrders}
              helpText="Total orders containing bundles"
            />
          </s-grid-item>
          <s-grid-item>
            <StatCard
              title="Conversion Rate"
              value={formatPercentage(stats.conversionRate)}
              helpText="Views → Purchases"
            />
          </s-grid-item>
        </s-grid>
      </s-section>

      <s-section heading="Quick Actions">
        <s-stack direction="inline" gap="base">
          <s-button onClick={() => navigate("/app/bundles/new")}>
            Create Bundle
          </s-button>
          <s-button
            variant="secondary"
            onClick={() => navigate("/app/bundles")}
          >
            View All Bundles
          </s-button>
          <s-button
            variant="secondary"
            onClick={() => navigate("/app/analytics")}
          >
            View Analytics
          </s-button>
          <s-button
            variant="secondary"
            onClick={() => navigate("/app/settings")}
          >
            Settings
          </s-button>
        </s-stack>
      </s-section>

      {stats.totalBundles === 0 && (
        <s-section heading="Getting Started">
          <s-stack direction="block" gap="base">
            <s-heading>
              Create your first bundle
            </s-heading>

            <s-text>
              BundleFlow helps you create powerful product bundles that use Shopify
              Cart Transform. Customers check out with the actual products, so
              inventory, fulfillment, and analytics are all handled automatically.
            </s-text>

            <s-stack direction="inline">
              <s-button
                variant="primary"
                onClick={() => navigate("/app/bundles/new")}
              >
                Create Your First Bundle
              </s-button>
            </s-stack>
          </s-stack>
        </s-section>
      )}
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
