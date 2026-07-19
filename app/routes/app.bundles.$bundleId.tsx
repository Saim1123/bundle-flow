import type { LoaderFunctionArgs, ActionFunctionArgs, HeadersFunction } from "react-router";
import { useLoaderData, useNavigate } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "~/shopify.server";
import { getBundle, deleteBundle, archiveBundle } from "~/services/bundle.service";
import { fetchProductsByIds } from "~/services/shopify-product.service";
import { handleActionError } from "~/lib/errors";
import { StatusBadge, BundleTypeBadge, ConfirmModal } from "~/components/ui";
import { formatDate, formatCurrency } from "~/utils/format";
import { BUNDLE_TYPE_LABELS } from "~/lib/constants";
import { useState } from "react";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const bundle = await getBundle(session.shop, params.bundleId!);

  // Enrich with live Shopify product data
  const productIds = [...new Set(bundle.items.map((i) => i.productId))];
  const productMap = await fetchProductsByIds(admin.graphql, productIds);
  const products = productIds.map((id) => productMap.get(id)).filter(Boolean);

  return { bundle, products };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  try {
    const { session } = await authenticate.admin(request);
    const formData = await request.formData();
    const intent = formData.get("intent") as string;

    if (intent === "delete") {
      await deleteBundle(session.shop, params.bundleId!);
      return { redirect: "/app/bundles" };
    }
    if (intent === "archive") {
      await archiveBundle(session.shop, params.bundleId!);
      return { success: true };
    }
    return { error: "Unknown action" };
  } catch (err) {
    return handleActionError(err);
  }
};

export default function BundleDetailPage() {
  const { bundle, products } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <s-page
      heading={bundle.name}
      breadcrumbs={[
        { content: "Bundles", onAction: () => navigate("/app/bundles") },
      ]}
    >
      <s-button
        slot="primary-action"
        variant="primary"
        onClick={() => navigate(`/app/bundles/${bundle.id}/edit`)}
      >
        Edit Bundle
      </s-button>

      <s-button
        slot="secondary-action"
        tone="critical"
        onClick={() => setConfirmDelete(true)}
      >
        Delete
      </s-button>

      {/* Overview */}
      <s-section heading="Bundle Information">
        <s-stack direction="block" gap="tight">
          <s-stack direction="inline" gap="tight">
            <s-text tone="subdued">Type:</s-text>
            <BundleTypeBadge type={bundle.type as any} />
          </s-stack>
          <s-stack direction="inline" gap="tight">
            <s-text tone="subdued">Status:</s-text>
            <StatusBadge status={bundle.status as any} />
          </s-stack>
          {bundle.description && (
            <s-stack direction="inline" gap="tight">
              <s-text tone="subdued">Description:</s-text>
              <s-text>{bundle.description}</s-text>
            </s-stack>
          )}
          <s-stack direction="inline" gap="tight">
            <s-text tone="subdued">Created:</s-text>
            <s-text>{formatDate(bundle.createdAt as unknown as string)}</s-text>
          </s-stack>
        </s-stack>
      </s-section>

      {/* Products */}
      <s-section heading={`Products (${products.length})`}>
        {products.length === 0 ? (
          <s-text tone="subdued">No products attached.</s-text>
        ) : (
          <s-resource-list>
            {products.map((product: any) => {
              const item = bundle.items.find(
                (i) => i.productId === product.id,
              );
              return (
                <s-resource-item key={product.id} id={product.id}>
                  <s-stack direction="inline" gap="base" align="center">
                    {product.featuredImage?.url && (
                      <s-thumbnail
                        source={product.featuredImage.url}
                        alt={product.title}
                        size="small"
                      />
                    )}
                    <s-stack direction="block" gap="none">
                      <s-text variant="headingSm">{product.title}</s-text>
                      <s-text tone="subdued" variant="bodySm">
                        Qty: {item?.quantity ?? 1}
                        {item?.isReward ? " · Reward" : ""}
                      </s-text>
                    </s-stack>
                  </s-stack>
                </s-resource-item>
              );
            })}
          </s-resource-list>
        )}
      </s-section>

      {/* Discount */}
      {bundle.discount && (
        <s-section heading="Discount">
          <s-text>
            {bundle.discount.type === "PERCENTAGE"
              ? `${bundle.discount.value}% off`
              : bundle.discount.type === "FREE"
                ? "Free"
                : `$${bundle.discount.value} off`}
          </s-text>
        </s-section>
      )}

      {/* Config */}
      <s-section heading="Configuration">
        <s-box padding="tight" background="subdued" borderRadius="base">
          <pre style={{ margin: 0, fontSize: "12px", whiteSpace: "pre-wrap" }}>
            <code>{JSON.stringify(bundle.config, null, 2)}</code>
          </pre>
        </s-box>
      </s-section>

      <ConfirmModal
        open={confirmDelete}
        title="Delete Bundle"
        message="Are you sure you want to permanently delete this bundle? This cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          navigate("/app/bundles");
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
