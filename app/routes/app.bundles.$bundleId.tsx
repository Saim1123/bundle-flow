import { useState, useEffect, useRef } from "react";
import type { LoaderFunctionArgs, ActionFunctionArgs, HeadersFunction } from "react-router";
import { useLoaderData, useNavigate, useFetcher } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { useAppBridge } from "@shopify/app-bridge-react";

import { authenticate } from "~/shopify.server";
import { getBundle, deleteBundle, updateBundle } from "~/services/bundle.service";
import { fetchProductsByIds } from "~/services/shopify-product.service";
import { handleActionError } from "~/lib/errors";
import { BundleTypeBadge, ConfirmModal } from "~/components/ui";
import { formatDate } from "~/utils/format";
import type { BundleStatus } from "~/types";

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

    if (intent === "save") {
      const updated = await updateBundle(session.shop, params.bundleId!, {
        name: formData.get("name") as string,
        description: (formData.get("description") as string) || null,
        status: formData.get("status") as any,
      });
      return { success: true, intent, bundleId: updated.id };
    }

    if (intent === "delete") {
      await deleteBundle(session.shop, params.bundleId!);
      return { deleted: true, intent };
    }

    return { error: "Unknown action" };
  } catch (err) {
    return handleActionError(err);
  }
};

const STATUS_OPTIONS: { label: string; value: BundleStatus }[] = [
  { label: "Draft", value: "DRAFT" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Archived", value: "ARCHIVED" },
];

export default function BundleDetailPage() {
  const { bundle, products } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const shopify = useAppBridge();
  const fetcher = useFetcher<{ success?: boolean; deleted?: boolean; intent?: string; error?: string }>();
  const toastRef = useRef<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [name, setName] = useState(bundle.name);
  const [description, setDescription] = useState(bundle.description ?? "");
  const [status, setStatus] = useState<BundleStatus>(bundle.status as BundleStatus);

  const isSaving = fetcher.state !== "idle";

  useEffect(() => {
    if (!fetcher.data) return;
    const key = `${fetcher.data.intent}-${Date.now()}`;
    if (toastRef.current === fetcher.data.intent) return;
    toastRef.current = fetcher.data.intent ?? null;

    if (fetcher.data.deleted) {
      shopify.toast.show("Bundle deleted");
      navigate("/app/bundles");
    } else if (fetcher.data.success) {
      shopify.toast.show("Bundle saved");
    } else if (fetcher.data.error) {
      shopify.toast.show(fetcher.data.error, { isError: true });
    }
  }, [fetcher.data]);

  function handleSave() {
    toastRef.current = null;
    fetcher.submit(
      { intent: "save", name, description, status },
      { method: "POST" },
    );
  }

  function handleDelete() {
    setConfirmDelete(false);
    toastRef.current = null;
    fetcher.submit({ intent: "delete" }, { method: "POST" });
  }

  return (
    <s-page heading={name || bundle.name}>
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
        variant="primary"
        disabled={isSaving}
        {...(isSaving ? { loading: true } : {})}
        onClick={handleSave}
      >
        Save
      </s-button>

      <s-section>
        <s-stack direction="block" gap="base">
          <s-text-field
            label="Bundle name"
            value={name}
            placeholder="e.g. Gaming Bundle"
            required
            onInput={(e: any) => setName(e.target.value)}
          />

          <s-text-area
            label="Description"
            value={description}
            placeholder="Describe this bundle..."
            onInput={(e: any) => setDescription(e.target.value)}
          />

          <s-select
            label="Status"
            value={status}
            onChange={(e: any) => setStatus(e.target.value as BundleStatus)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <s-option
                key={opt.value}
                value={opt.value}
                {...(status === opt.value ? { selected: true } : {})}
              >
                {opt.label}
              </s-option>
            ))}
          </s-select>

          <s-stack direction="inline" gap="small">
            <s-text tone="neutral">Bundle type:</s-text>
            <BundleTypeBadge type={bundle.type as any} />
          </s-stack>
          <s-text tone="neutral">
            Created: {formatDate(bundle.createdAt as unknown as string)}
          </s-text>
        </s-stack>
      </s-section>

      <s-section heading={`Products (${products.length})`}>
        {products.length === 0 ? (
          <s-text tone="neutral">No products attached.</s-text>
        ) : (
          <s-table>
            <s-table-header-row>
              <s-table-header>Product</s-table-header>
              <s-table-header format="numeric">Qty</s-table-header>
              <s-table-header>Role</s-table-header>
            </s-table-header-row>
            <s-table-body>
              {products.map((product: any) => {
                const item = bundle.items.find((i) => i.productId === product.id);
                return (
                  <s-table-row key={product.id}>
                    <s-table-cell>
                      <s-stack direction="inline" gap="base">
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
                      {item?.isReward ? (
                        <s-badge tone="success">Reward</s-badge>
                      ) : (
                        <s-badge>Trigger</s-badge>
                      )}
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
        <s-box padding="base" background="subdued" borderRadius="base">
          <pre style={{ margin: 0, fontSize: "12px", whiteSpace: "pre-wrap" }}>
            <code>{JSON.stringify(bundle.config, null, 2)}</code>
          </pre>
        </s-box>
      </s-section>

      <s-stack direction="inline" gap="base" justifyContent="end">
        <s-button
          tone="critical"
          variant="primary"
          onClick={(e: any) => { e.stopPropagation(); setConfirmDelete(true); }}
        >
          Delete Bundle
        </s-button>
      </s-stack>

      <ConfirmModal
        open={confirmDelete}
        title="Delete Bundle"
        message="Are you sure you want to permanently delete this bundle? This cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
