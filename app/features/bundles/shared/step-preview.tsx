import type { WizardFormState } from "~/types";
import { BUNDLE_TYPE_LABELS, BUNDLE_STATUS_LABELS, DISCOUNT_TYPE_LABELS } from "~/lib/constants";
import { getBundleTypeIcon } from "~/utils/bundle";
import { StatusBadge } from "~/components/ui";

interface StepPreviewProps {
  formState: WizardFormState;
}

export function StepPreview({ formState }: StepPreviewProps) {
  const { type, name, description, status, items, discount, config } = formState;

  return (
    <s-section heading="Bundle Preview">
      <s-stack direction="block" gap="base">
        {/* Header */}
        <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
          <s-stack direction="block" gap="tight">
            <s-stack direction="inline" gap="tight" align="center">
              {type && (
                <s-text variant="headingLg">
                  {getBundleTypeIcon(type)}
                </s-text>
              )}
              <s-text variant="headingMd">
                {name || "Unnamed Bundle"}
              </s-text>
              <StatusBadge status={status} />
            </s-stack>
            {type && (
              <s-badge tone="info">{BUNDLE_TYPE_LABELS[type]}</s-badge>
            )}
            {description && (
              <s-text tone="subdued">{description}</s-text>
            )}
          </s-stack>
        </s-box>

        {/* Products */}
        {items.length > 0 && (
          <s-section heading={`Products (${items.length})`}>
            <s-stack direction="block" gap="tight">
              {items.map((product) => (
                <s-stack key={product.id} direction="inline" gap="tight" align="center">
                  {product.featuredImage?.url && (
                    <s-thumbnail
                      source={product.featuredImage.url}
                      alt={product.title}
                      size="extraSmall"
                    />
                  )}
                  <s-text>{product.title}</s-text>
                  <s-text tone="subdued">× {product.quantity}</s-text>
                  {product.isReward && (
                    <s-badge tone="success">Reward</s-badge>
                  )}
                </s-stack>
              ))}
            </s-stack>
          </s-section>
        )}

        {/* Discount */}
        {discount && discount.value > 0 && (
          <s-section heading="Discount">
            <s-text>
              {DISCOUNT_TYPE_LABELS[discount.type]}:{" "}
              {discount.type === "PERCENTAGE"
                ? `${discount.value}%`
                : discount.type === "FREE"
                  ? "Free"
                  : `$${discount.value}`}
            </s-text>
          </s-section>
        )}

        {/* Config */}
        {config && Object.keys(config).length > 0 && (
          <s-section heading="Configuration">
            <s-box
              padding="tight"
              background="subdued"
              borderRadius="base"
            >
              <pre style={{ margin: 0, fontSize: "12px", whiteSpace: "pre-wrap" }}>
                <code>{JSON.stringify(config, null, 2)}</code>
              </pre>
            </s-box>
          </s-section>
        )}
      </s-stack>
    </s-section>
  );
}
