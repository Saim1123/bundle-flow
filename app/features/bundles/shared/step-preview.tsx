import type { WizardFormState } from "~/types";
import { BUNDLE_TYPE_LABELS, DISCOUNT_TYPE_LABELS } from "~/lib/constants";
import { StatusBadge } from "~/components/ui";

interface StepPreviewProps {
  formState: WizardFormState;
}

export function StepPreview({ formState }: StepPreviewProps) {
  const { type, name, description, status, items, discount, config, coverImage } = formState;

  return (
    <s-section heading="Bundle Preview">
      <s-stack direction="block" gap="base">
        {/* Header */}
        <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
          <s-stack direction="block" gap="base">
            <s-stack direction="inline" gap="small" alignItems="center">
              <s-heading>
                {name || "Unnamed Bundle"}
              </s-heading>
              <StatusBadge status={status} />
              {type && (
                <s-badge tone="info">{BUNDLE_TYPE_LABELS[type]}</s-badge>
              )}
            </s-stack>
            {description && (
              <s-text color="subdued">{description}</s-text>
            )}
          </s-stack>
        </s-box>

        {/* Cover Image */}
        {coverImage && (
          <s-section heading="Bundle Image">
            <div
              style={{
                borderRadius: "var(--p-border-radius-200, 8px)",
                overflow: "hidden",
                border: "1px solid var(--p-color-border-subdued, #e1e3e5)",
                display: "inline-block",
              }}
            >
              <img
                src={coverImage.url}
                alt={coverImage.altText || "Bundle image"}
                style={{
                  display: "block",
                  maxWidth: "240px",
                  maxHeight: "180px",
                  objectFit: "cover",
                }}
              />
            </div>
            {coverImage.altText && (
              <s-text color="subdued">{coverImage.altText}</s-text>
            )}
          </s-section>
        )}

        {/* Products */}
        {items.length > 0 && (
          <s-section heading={`Products (${items.length})`}>
            <s-stack direction="block" gap="base">
              {items.map((product) => (
                <s-stack key={product.id} direction="inline" gap="base" alignItems="center">
                  {product.featuredImage?.originalSrc && (
                    <s-thumbnail
                      src={product.featuredImage.originalSrc}
                      alt={product.title}
                      size="base"
                    />
                  )}
                  <s-text>{product.title}</s-text>
                  <s-text color="subdued">× {product.quantity}</s-text>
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
              padding="base"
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
