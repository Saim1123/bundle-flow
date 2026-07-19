import { useState } from "react";
import type { LoaderFunctionArgs, ActionFunctionArgs, HeadersFunction } from "react-router";
import { useLoaderData, useNavigate } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";

import { authenticate } from "~/shopify.server";
import { getBundle, deleteBundle, archiveBundle } from "~/services/bundle.service";
import { fetchProductsByIds } from "~/services/shopify-product.service";
import { handleActionError } from "~/lib/errors";
import { StatusBadge, BundleTypeBadge, ConfirmModal } from "~/components/ui";
import { formatDate } from "~/utils/format";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const bundle = await getBundle(session.shop, params.bundleId!);

  const productIds = [...new Set(bundle.items.map((i) => i.productId))];
  const productMap = await fetchProductsByIds(admin, productIds);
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
    <s-page heading={bundle.name}>
      <s-button
        slot="breadcrumb-actions"
        variant="tertiary"
        icon="arrow-left"
        onClick={() => navigate("/app/bundles")}
      >
        Bundles
      </s-button>
      <s-button
        slot="primary-action"
        tone="critical"
        onClick={() => navigate(`/app/bundles/${bundle.id}/edit`)}
      >
        Edit Bundle
      </s-button>

      <s-section padding="base">
        <s-stack direction="inline" gap="base" alignItems="center">
          {bundle.coverImageUrl && (
            <s-thumbnail
              src={bundle.coverImageUrl}
              alt={bundle.name}
              size="large"
            />
          )}

          <s-stack direction="block" gap="small">
            <s-stack direction="inline" gap="small" alignItems="center" justifyContent="space-between">
              <s-heading>{bundle.name}</s-heading>

              <s-stack direction="inline" gap="small">
                <BundleTypeBadge type={bundle.type as any} />
                <StatusBadge status={bundle.status as any} />
              </s-stack>
            </s-stack>

            {bundle.description && (
              <s-paragraph tone="neutral">
                {bundle.description}
              </s-paragraph>
            )}

            <s-stack direction="inline" gap="small">
              <s-text color="subdued">Created:</s-text>
              <s-text>{formatDate(bundle.createdAt as unknown as string)}</s-text>
            </s-stack>
          </s-stack>
        </s-stack>
      </s-section>

      <s-section heading={`Products (${products.length})`}>
        {products.length === 0 ? (
          <s-text color="subdued">No products attached.</s-text>
        ) : (
          <s-table>
            <s-table-header>
              <s-table-header-row>
                <s-table-header>Product</s-table-header>
                <s-table-header>Quantity</s-table-header>
                <s-table-header>Reward</s-table-header>
              </s-table-header-row>
            </s-table-header>

            <s-table-body>
              {products.map((product: any) => {
                const item = bundle.items.find(
                  (i) => i.productId === product.id,
                );

                return (
                  <s-table-row key={product.id}>
                    <s-table-cell>
                      <s-stack direction="inline" gap="base" alignItems="center">
                        {product.featuredImage?.url && (
                          <s-thumbnail
                            src={product.featuredImage.url}
                            alt={product.title}
                            size="small"
                          />
                        )}

                        <s-text>{product.title}</s-text>
                      </s-stack>
                    </s-table-cell>

                    <s-table-cell>{item?.quantity ?? 1}</s-table-cell>

                    <s-table-cell>
                      {item?.isReward ? "Yes" : "No"}
                    </s-table-cell>
                  </s-table-row>
                );
              })}
            </s-table-body>
          </s-table>
        )}
      </s-section>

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

      <s-section heading="Configuration">
        <s-box padding="small" background="subdued" borderRadius="base">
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

      <s-stack alignItems="end">
        <s-button
          tone="critical"
          variant="primary"
          icon="delete"
          onClick={() => setConfirmDelete(true)}
        >
          Delete Bundle
        </s-button>
      </s-stack>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
