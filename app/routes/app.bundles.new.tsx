import type { ActionFunctionArgs, HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useNavigate } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "~/shopify.server";
import { createBundle } from "~/services/bundle.service";
import { handleActionError } from "~/lib/errors";
import { BundleWizard } from "~/features/bundles/shared/bundle-wizard";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return null;
};

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const { session } = await authenticate.admin(request);
    const formData = await request.formData();

    const bundle = await createBundle(session.shop, {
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

    return { bundleId: bundle.id };
  } catch (err) {
    return handleActionError(err);
  }
};

export default function NewBundlePage() {
  const navigate = useNavigate();

  return (
    <s-page
      heading="Create Bundle"
      breadcrumbActions={[
        {
          content: "Bundles",
          onAction: () => navigate("/app/bundles"),
        },
      ]}
    >
      <BundleWizard
        onSuccess={(bundleId) => navigate(`/app/bundles/${bundleId}`)}
      />
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
