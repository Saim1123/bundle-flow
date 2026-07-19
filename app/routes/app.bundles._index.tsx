import { useState, useEffect, useRef } from "react";
import type {
  LoaderFunctionArgs,
  ActionFunctionArgs,
  HeadersFunction,
} from "react-router";
import { useLoaderData, useNavigate, useFetcher, useSearchParams } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { useAppBridge } from "@shopify/app-bridge-react";

import { authenticate } from "~/shopify.server";
import { listBundles, deleteBundle, archiveBundle, duplicateBundle } from "~/services/bundle.service";
import { handleActionError } from "~/lib/errors";
import { StatusBadge, BundleTypeBadge, ConfirmModal, EmptyState } from "~/components/ui";
import { ITEMS_PER_PAGE } from "~/lib/constants";
import { formatDate } from "~/utils/format";
import type { BundleWithRelations } from "~/repositories/bundle.repository";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const url = new URL(request.url);

  const filters = {
    search: url.searchParams.get("search") ?? undefined,
    type: url.searchParams.get("type") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    page: parseInt(url.searchParams.get("page") ?? "1", 10),
    sortKey: url.searchParams.get("sortKey") ?? "createdAt",
    sortDirection: (url.searchParams.get("sortDir") ?? "desc") as "asc" | "desc",
  };

  const { bundles, total } = await listBundles(session.shop, filters);
  return { bundles, total, filters, page: filters.page };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const { session } = await authenticate.admin(request);
    const formData = await request.formData();
    const intent = formData.get("intent") as string;
    const bundleId = formData.get("bundleId") as string;

    switch (intent) {
      case "delete":
        await deleteBundle(session.shop, bundleId);
        return { success: true, intent };
      case "archive":
        await archiveBundle(session.shop, bundleId);
        return { success: true, intent };
      case "duplicate": {
        const dup = await duplicateBundle(session.shop, bundleId);
        return { success: true, intent, bundleId: dup.id };
      }
      default:
        return { error: "Unknown action" };
    }
  } catch (err) {
    return handleActionError(err);
  }
};

const BUNDLE_TYPE_OPTIONS = [
  { label: "All Types", value: "" },
  { label: "Fixed Bundle", value: "FIXED" },
  { label: "Mix & Match", value: "MIX_AND_MATCH" },
  { label: "Buy X Get Y", value: "BUY_X_GET_Y" },
  { label: "Volume Bundle", value: "VOLUME" },
  { label: "Frequently Bought Together", value: "FREQUENTLY_BOUGHT_TOGETHER" },
];

const STATUS_OPTIONS = [
  { label: "All Statuses", value: "" },
  { label: "Active", value: "ACTIVE" },
  { label: "Draft", value: "DRAFT" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Archived", value: "ARCHIVED" },
];

export default function BundlesPage() {
  const { bundles, total, filters, page } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const fetcher = useFetcher<{ success?: boolean; intent?: string; error?: string; bundleId?: string }>();
  const shopify = useAppBridge();
  const toastRef = useRef<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);
  const currentType = filters.type ?? "";
  const currentStatus = filters.status ?? "";

  // Show toast only once per action response
  useEffect(() => {
    const key = fetcher.data?.intent ?? fetcher.data?.error ?? null;
    if (!key || toastRef.current === key) return;
    toastRef.current = key;

    if (fetcher.data?.success) {
      const msg =
        fetcher.data.intent === "delete"
          ? "Bundle deleted"
          : fetcher.data.intent === "archive"
            ? "Bundle archived"
            : "Bundle duplicated";
      shopify.toast.show(msg);
    } else if (fetcher.data?.error) {
      shopify.toast.show(fetcher.data.error, { isError: true });
    }
  }, [fetcher.data]);

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set("page", "1");
    setSearchParams(params);
  }

  function handleAction(intent: string, bundleId: string) {
    if (intent === "delete") {
      setConfirmDelete(bundleId);
      return;
    }
    toastRef.current = null; // reset so next toast fires
    fetcher.submit({ intent, bundleId }, { method: "POST" });
  }

  return (
    <s-page heading="Bundles">
      <s-button
        slot="primary-action"
        variant="primary"
        onClick={() => navigate("/app/bundles/new")}
      >
        Create Bundle
      </s-button>

      {bundles.length === 0 && !filters.search && !filters.type && !filters.status ? (
        <EmptyState
          heading="No bundles yet"
          description="Create your first bundle to get started."
          action={{
            label: "Create Bundle",
            onClick: () => navigate("/app/bundles/new"),
          }}
        />
      ) : (
        <s-table>
          {/* ── Search field built into the table filter slot ── */}
          <s-search-field
            slot="filters"
            label="Search bundles"
            label-accessibility-visibility="exclusive"
            placeholder="Search bundles..."
            value={filters.search ?? ""}
            onInput={(e: any) => updateFilter("search", e.target.value)}
          />

          {/* ── Type filter ── */}
          <s-select
            slot="filters"
            label="Type"
            value={currentType}
            onChange={(e: any) => updateFilter("type", e.target.value)}
          >
            {BUNDLE_TYPE_OPTIONS.map((opt) => (
              <s-option
                key={opt.value}
                value={opt.value}
                {...(currentType === opt.value ? { selected: true } : {})}
              >
                {opt.label}
              </s-option>
            ))}
          </s-select>

          {/* ── Status filter ── */}
          <s-select
            slot="filters"
            label="Status"
            value={currentStatus}
            onChange={(e: any) => updateFilter("status", e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <s-option
                key={opt.value}
                value={opt.value}
                {...(currentStatus === opt.value ? { selected: true } : {})}
              >
                {opt.label}
              </s-option>
            ))}
          </s-select>

          {/* ── Table headers ── */}
          <s-table-header-row>
            <s-table-header>Bundle</s-table-header>
            <s-table-header>Type</s-table-header>
            <s-table-header>Status</s-table-header>
            <s-table-header format="numeric">Products</s-table-header>
            <s-table-header format="numeric">Discount</s-table-header>
            <s-table-header>Created</s-table-header>
            <s-table-header>Actions</s-table-header>
          </s-table-header-row>

          {/* ── Table body ── */}
          <s-table-body>
            {bundles.length === 0 ? (
              <s-table-row>
                <s-table-cell>
                  <s-text tone="neutral">No bundles match your filters.</s-text>
                </s-table-cell>
              </s-table-row>
            ) : (
              bundles.map((bundle: BundleWithRelations) => (
                <s-table-row key={bundle.id}>
                  {/* Bundle name + image */}
                  <s-table-cell>
                    <s-stack direction="inline" gap="base">
                      {bundle.coverImageUrl && (
                        <s-thumbnail
                          src={bundle.coverImageUrl}
                          alt={bundle.name}
                          size="small"
                        />
                      )}
                      <s-link onClick={() => navigate(`/app/bundles/${bundle.id}`)}>
                        {bundle.name}
                      </s-link>
                    </s-stack>
                  </s-table-cell>

                  {/* Type */}
                  <s-table-cell>
                    <BundleTypeBadge type={bundle.type as any} />
                  </s-table-cell>

                  {/* Status */}
                  <s-table-cell>
                    <StatusBadge status={bundle.status as any} />
                  </s-table-cell>

                  {/* Products count */}
                  <s-table-cell>{bundle.items.length}</s-table-cell>

                  {/* Discount */}
                  <s-table-cell>
                    {bundle.discount ? (
                      bundle.discount.type === "PERCENTAGE"
                        ? `${bundle.discount.value}%`
                        : bundle.discount.type === "FREE"
                          ? "Free"
                          : `$${bundle.discount.value}`
                    ) : (
                      <s-text tone="neutral">None</s-text>
                    )}
                  </s-table-cell>

                  {/* Created date */}
                  <s-table-cell>
                    <s-text tone="neutral">
                      {formatDate(bundle.createdAt as unknown as string)}
                    </s-text>
                  </s-table-cell>

                  {/* Row actions */}
                  <s-table-cell>
                    <s-stack direction="inline" gap="base">
                      <s-button
                        variant="tertiary"
                        onClick={() => navigate(`/app/bundles/${bundle.id}/edit`)}
                      >
                        Edit
                      </s-button>
                      <s-button
                        variant="tertiary"
                        onClick={() => handleAction("duplicate", bundle.id)}
                      >
                        Duplicate
                      </s-button>
                      <s-button
                        variant="tertiary"
                        onClick={() => handleAction("archive", bundle.id)}
                      >
                        Archive
                      </s-button>
                      <s-button
                        variant="tertiary"
                        tone="critical"
                        onClick={() => handleAction("delete", bundle.id)}
                      >
                        Delete
                      </s-button>
                    </s-stack>
                  </s-table-cell>
                </s-table-row>
              ))
            )}
          </s-table-body>
        </s-table>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <s-section>
          <s-stack direction="inline" gap="base">
            <s-button
              disabled={page <= 1}
              onClick={() => updateFilter("page", String(page - 1))}
            >
              Previous
            </s-button>
            <s-text>Page {page} of {totalPages}</s-text>
            <s-button
              disabled={page >= totalPages}
              onClick={() => updateFilter("page", String(page + 1))}
            >
              Next
            </s-button>
          </s-stack>
        </s-section>
      )}

      {/* Delete confirmation */}
      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Delete Bundle"
        message="Are you sure you want to delete this bundle? This action cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (confirmDelete) {
            toastRef.current = null;
            fetcher.submit(
              { intent: "delete", bundleId: confirmDelete },
              { method: "POST" },
            );
          }
          setConfirmDelete(null);
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
