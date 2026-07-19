import type { LoaderFunctionArgs, ActionFunctionArgs, HeadersFunction } from "react-router";
import { useLoaderData, useNavigate } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "~/shopify.server";
import { getBundle, updateBundle } from "~/services/bundle.service";
import { fetchProductsByIds } from "~/services/shopify-product.service";
import { handleActionError } from "~/lib/errors";
import { BundleWizard } from "~/features/bundles/shared/bundle-wizard";
import type { WizardFormState, SelectedProduct } from "~/types";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const bundle = await getBundle(session.shop, params.bundleId!);

  // Enrich items with product data from Shopify
  const productIds = [...new Set(bundle.items.map((i) => i.productId))];
  const productMap = await fetchProductsByIds(admin.graphql, productIds);

  const enrichedItems: SelectedProduct[] = bundle.items.map((item) => {
    const product = productMap.get(item.productId);
    return {
      id: item.productId,
      title: product?.title ?? "Unknown Product",
      handle: product?.handle ?? "",
      featuredImage: product?.featuredImage ?? null,
      variants: (product?.variants?.edges ?? []).map((e: any) => e.node),
      selectedVariantId: item.variantId ?? undefined,
      quantity: item.quantity,
      isReward: item.isReward,
    };
  });

  return { bundle, enrichedItems };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  try {
    const { session } = await authenticate.admin(request);

    // Support both PUT (from wizard) and POST
    const formData = await request.formData();

    const updated = await updateBundle(session.shop, params.bundleId!, {
      name: formData.get("name") as string,
      description: (formData.get("description") as string) || null,
      type: formData.get("type") as any,
      status: formData.get("status") as any,
      config: JSON.parse(formData.get("config") as string),
      coverImageUrl: (formData.get("coverImageUrl") as string) || null,
      items: JSON.parse(formData.get("items") as string),
      collections: JSON.parse(formData.get("collections") as string),
      discount: (() => {
        const raw = formData.get("discount");
        if (!raw) return null;
        const d = JSON.parse(raw as string);
        return d.value > 0 ? d : null;
      })(),
    });

    return { bundleId: updated.id };
  } catch (err) {
    return handleActionError(err);
  }
};

export default function EditBundlePage() {
  const { bundle, enrichedItems } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  const initialState: Partial<WizardFormState> = {
    type: bundle.type as any,
    name: bundle.name,
    description: bundle.description ?? "",
    status: bundle.status as any,
    items: enrichedItems,
    collections: [],
    config: (bundle.config ?? {}) as any,
    discount: bundle.discount
      ? { type: bundle.discount.type as any, value: bundle.discount.value }
      : { type: "PERCENTAGE", value: 0 },
  };

  return (
    <s-page
      heading="Edit Bundle"
      breadcrumbs={[
        { content: "Bundles", onAction: () => navigate("/app/bundles") },
        {
          content: bundle.name,
          onAction: () => navigate(`/app/bundles/${bundle.id}`),
        },
      ]}
    >
      <BundleWizard
        initialState={initialState}
        bundleId={bundle.id}
        onSuccess={(bundleId) => navigate(`/app/bundles/${bundleId}`)}
      />
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
