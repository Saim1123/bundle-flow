import type { BuyXGetYBundleConfig } from "~/types";

interface BuyXGetYRulesStepProps {
  config: BuyXGetYBundleConfig;
  onChange: (config: BuyXGetYBundleConfig) => void;
}

export function BuyXGetYRulesStep({ config, onChange }: BuyXGetYRulesStepProps) {
  return (
    <s-section heading="Buy X Get Y Rules">
      <s-stack direction="block" gap="base">
        <s-paragraph>
          Configure the trigger quantity (Buy X) and the reward quantity (Get
          Y). Mark the reward products in the Products step.
        </s-paragraph>

        <s-stack direction="inline" gap="base">
          <s-text-field
            label="Buy Quantity (X)"
            type="number"
            value={String(config.buyQuantity)}
            min="1"
            helpText="How many trigger products the customer needs to buy."
            onInput={(e: any) =>
              onChange({
                ...config,
                buyQuantity: parseInt(e.target.value, 10) || 1,
              })
            }
          />
          <s-text-field
            label="Get Quantity (Y)"
            type="number"
            value={String(config.getQuantity)}
            min="1"
            helpText="How many reward products the customer gets."
            onInput={(e: any) =>
              onChange({
                ...config,
                getQuantity: parseInt(e.target.value, 10) || 1,
              })
            }
          />
        </s-stack>

        <s-text-field
          label="Reward Discount (%)"
          type="number"
          value={String(config.rewardDiscount)}
          min="0"
          max="100"
          suffix="%"
          helpText="100% = free. 50% = half price. Applied to reward products."
          onInput={(e: any) =>
            onChange({
              ...config,
              rewardDiscount: parseInt(e.target.value, 10) || 0,
            })
          }
        />

        <s-box
          padding="base"
          background="info-subdued"
          borderRadius="base"
        >
          <s-text tone="info" variant="bodySm">
            Example: Buy {config.buyQuantity} → Get {config.getQuantity} at{" "}
            {config.rewardDiscount === 100
              ? "FREE"
              : `${config.rewardDiscount}% off`}
          </s-text>
        </s-box>
      </s-stack>
    </s-section>
  );
}
