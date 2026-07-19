import { useState } from "react";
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
import { BUNDLE_TYPE_LABELS, ITEMS_PER_PAGE } from "~/lib/constants";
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
      case "duplicate":
        const dup = await duplicateBundle(session.shop, bundleId);
        return { success: true, intent, bundleId: dup.id };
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

  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [searchValue, setSearchValue] = useState(filters.search ?? "");

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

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

  function handleSearch() {
    updateFilter("search", searchValue);
  }

  function handleAction(intent: string, bundleId: string) {
    if (intent === "delete") {
      setConfirmDelete(bundleId);
      return;
    }
    fetcher.submit(
      { intent, bundleId },
      { method: "POST" },
    );
  }

  // Toast on action success
  if (fetcher.data?.success) {
    const msg =
      fetcher.data.intent === "delete"
        ? "Bundle deleted"
        : fetcher.data.intent === "archive"
          ? "Bundle archived"
          : "Bundle duplicated";
    shopify.toast.show(msg);
  }

  if (fetcher.data?.error) {
    shopify.toast.show(fetcher.data.error, { isError: true });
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

      {/* Filters */}
      <s-section>
        <s-stack direction="inline" gap="base" align="end">
          <s-text-field
            label="Search"
            value={searchValue}
            placeholder="Search bundles..."
            clearButton
            onInput={(e: any) => setSearchValue(e.target.value)}
            onClearButtonClick={() => {
              setSearchValue("");
              updateFilter("search", "");
            }}
          />
          <s-button onClick={handleSearch}>Search</s-button>

          <s-select
            label="Type"
            value={filters.type ?? ""}
            onChange={(e: any) => updateFilter("type", e.target.value)}
          >
            {BUNDLE_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </s-select>

          <s-select
            label="Status"
            value={filters.status ?? ""}
            onChange={(e: any) => updateFilter("status", e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </s-select>
        </s-stack>
      </s-section>

      {/* Table */}
      {bundles.length === 0 ? (
        <EmptyState
          heading="No bundles found"
          description="Create your first bundle to get started."
          action={{
            label: "Create Bundle",
            onClick: () => navigate("/app/bundles/new"),
          }}
        />
      ) : (
        <s-index-table
          resource-name={{ singular: "bundle", plural: "bundles" }}
          item-count={total}
          headings={[
            { title: "Bundle" },
            { title: "Type" },
            { title: "Status" },
            { title: "Products" },
            { title: "Discount" },
            { title: "Created" },
            { title: "Actions" },
          ]}
        >
          {bundles.map((bundle: BundleWithRelations) => (
            <s-index-table-row key={bundle.id} id={bundle.id}>
              {/* Bundle name + image */}
              <s-index-table-cell>
                <s-stack direction="inline" gap="tight" align="center">
                  {bundle.coverImageUrl && (
                    <s-thumbnail
                      source={bundle.coverImageUrl}
                      alt={bundle.name}
                      size="small"
                    />
                  )}
                  <s-link onClick={() => navigate(`/app/bundles/${bundle.id}`)}>
                    {bundle.name}
                  </s-link>
                </s-stack>
              </s-index-table-cell>

              <s-index-table-cell>
                <BundleTypeBadge type={bundle.type as any} />
              </s-index-table-cell>

              <s-index-table-cell>
                <StatusBadge status={bundle.status as any} />
              </s-index-table-cell>

              <s-index-table-cell>
                <s-text>{bundle.items.length}</s-text>
              </s-index-table-cell>

              <s-index-table-cell>
                {bundle.discount ? (
                  <s-text>
                    {bundle.discount.type === "PERCENTAGE"
                      ? `${bundle.discount.value}%`
                      : bundle.discount.type === "FREE"
                        ? "Free"
                        : `$${bundle.discount.value}`}
                  </s-text>
                ) : (
                  <s-text tone="subdued">None</s-text>
                )}
              </s-index-table-cell>

              <s-index-table-cell>
                <s-text tone="subdued">
                  {formatDate(bundle.createdAt as unknown as string)}
                </s-text>
              </s-index-table-cell>

              <s-index-table-cell>
                <s-stack direction="inline" gap="tight">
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
              </s-index-table-cell>
            </s-index-table-row>
          ))}
        </s-index-table>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <s-section>
          <s-stack direction="inline" gap="base" align="center">
            <s-button
              disabled={page <= 1}
              onClick={() => updateFilter("page", String(page - 1))}
            >
              Previous
            </s-button>
            <s-text>
              Page {page} of {totalPages}
            </s-text>
            <s-button
              disabled={page >= totalPages}
              onClick={() => updateFilter("page", String(page + 1))}
            >
              Next
            </s-button>
          </s-stack>
        </s-section>
      )}

      {/* Confirm Delete */}
      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Delete Bundle"
        message="Are you sure you want to delete this bundle? This action cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (confirmDelete) {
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
