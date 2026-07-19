import type {
  LoaderFunctionArgs,
  ActionFunctionArgs,
  HeadersFunction,
} from "react-router";
import { useLoaderData, useFetcher } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "~/shopify.server";
import { getSettings, updateSettings } from "~/services/settings.service";
import { handleActionError } from "~/lib/errors";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const settings = await getSettings(session.shop);
  return { settings };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const { session } = await authenticate.admin(request);
    const formData = await request.formData();

    const updated = await updateSettings(session.shop, {
      currency: formData.get("currency") as string,
      defaultDiscountType: formData.get("defaultDiscountType") as any,
      cartTransformEnabled: formData.get("cartTransformEnabled") === "true",
      analyticsEnabled: formData.get("analyticsEnabled") === "true",
    });

    return { success: true, settings: updated };
  } catch (err) {
    return handleActionError(err);
  }
};

const CURRENCY_OPTIONS = [
  { label: "US Dollar (USD)", value: "USD" },
  { label: "Euro (EUR)", value: "EUR" },
  { label: "British Pound (GBP)", value: "GBP" },
  { label: "Canadian Dollar (CAD)", value: "CAD" },
  { label: "Australian Dollar (AUD)", value: "AUD" },
];

const DISCOUNT_TYPE_OPTIONS = [
  { label: "Percentage", value: "PERCENTAGE" },
  { label: "Fixed Amount", value: "FIXED_AMOUNT" },
];

export default function SettingsPage() {
  const { settings } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ success?: boolean; error?: string }>();
  const shopify = useAppBridge();

  if (fetcher.data?.success) {
    shopify.toast.show("Settings saved successfully");
  }
  if (fetcher.data?.error) {
    shopify.toast.show(fetcher.data.error, { isError: true });
  }

  const isSaving = fetcher.state !== "idle";

  return (
    <s-page heading="Settings">
      <fetcher.Form method="POST">
        {/* Currency */}
        <s-stack gap="base">
          <s-section heading="Currency & Pricing">
            <s-stack direction="block" gap="base">
              <s-select
                label="Default Currency"
                name="currency"
                value={settings.currency}
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <s-option key={opt.value} value={opt.value}>
                    {opt.label}
                  </s-option>
                ))}
              </s-select>

              <s-select
                label="Default Discount Type"
                name="defaultDiscountType"
                value={settings.defaultDiscountType}
              >
                {DISCOUNT_TYPE_OPTIONS.map((opt) => (
                  <s-option key={opt.value} value={opt.value}>
                    {opt.label}
                  </s-option>
                ))}
              </s-select>
            </s-stack>
          </s-section>

          {/* Cart Transform */}
          <s-section heading="Cart Transform">
            <s-stack direction="block" gap="base">
              <s-paragraph>
                Cart Transform ensures customers check out with the actual bundle
                products instead of a placeholder. Inventory and fulfillment are
                managed automatically by Shopify.
              </s-paragraph>
              <input
                type="hidden"
                name="cartTransformEnabled"
                value={settings.cartTransformEnabled ? "true" : "false"}
              />
              <s-checkbox
                name="cartTransformEnabledUI"
                label="Enable Cart Transform for all bundles"
                defaultChecked={settings.cartTransformEnabled}
                onChange={(e: any) => {
                  const hidden = document.querySelector<HTMLInputElement>(
                    'input[name="cartTransformEnabled"]',
                  );

                  if (hidden) {
                    hidden.value = e.currentTarget.checked ? "true" : "false";
                  }
                }}
              />
            </s-stack>
          </s-section>

          {/* Analytics */}
          <s-section heading="Analytics">
            <s-stack direction="block" gap="base">
              <s-paragraph>
                Track views, add-to-cart events, purchases, and revenue for each
                bundle.
              </s-paragraph>
              <input
                type="hidden"
                name="analyticsEnabled"
                value={settings.analyticsEnabled ? "true" : "false"}
              />
              <s-checkbox
                name="analyticsEnabledUI"
                label="Enable bundle analytics tracking"
                defaultChecked={settings.analyticsEnabled}
                onChange={(e: any) => {
                  const hidden = document.querySelector<HTMLInputElement>(
                    'input[name="analyticsEnabled"]',
                  );

                  if (hidden) {
                    hidden.value = e.target.checked ? "true" : "false";
                  }
                }}
              />
            </s-stack>
          </s-section>

          <s-section>
            <s-button
              variant="primary"
              type="submit"
              {...(isSaving ? { loading: true } : {})}
            >
              Save Settings
            </s-button>
          </s-section>
        </s-stack>
      </fetcher.Form>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
