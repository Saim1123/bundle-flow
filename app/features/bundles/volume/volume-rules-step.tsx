import type { VolumeBundleConfig, VolumeTier } from "~/types";

interface VolumeRulesStepProps {
  config: VolumeBundleConfig;
  onChange: (config: VolumeBundleConfig) => void;
}

export function VolumeRulesStep({ config, onChange }: VolumeRulesStepProps) {
  function updateTier(index: number, field: keyof VolumeTier, value: number) {
    const tiers = [...config.tiers];
    tiers[index] = { ...tiers[index], [field]: value };
    onChange({ ...config, tiers });
  }

  function addTier() {
    const lastTier = config.tiers[config.tiers.length - 1];
    onChange({
      ...config,
      tiers: [
        ...config.tiers,
        {
          quantity: (lastTier?.quantity ?? 0) + 1,
          discount: Math.min((lastTier?.discount ?? 0) + 5, 100),
        },
      ],
    });
  }

  function removeTier(index: number) {
    onChange({
      ...config,
      tiers: config.tiers.filter((_, i) => i !== index),
    });
  }

  return (
    <s-section heading="Volume Discount Tiers">
      <s-stack direction="block" gap="base">
        <s-paragraph>
          Set quantity-based discount tiers. Customers receive larger discounts
          when they buy more.
        </s-paragraph>

        {config.tiers.map((tier, index) => (
          <s-box
            // biome-ignore lint/suspicious/noArrayIndexKey: tiers are ordered
            key={index}
            padding="base"
            borderWidth="base"
            borderRadius="base"
            background="subdued"
          >
            <s-stack direction="inline" gap="base" align="end">
              <s-text-field
                label="Quantity"
                type="number"
                value={String(tier.quantity)}
                min="1"
                onInput={(e: any) =>
                  updateTier(
                    index,
                    "quantity",
                    parseInt(e.target.value, 10) || 1,
                  )
                }
              />
              <s-text-field
                label="Discount (%)"
                type="number"
                value={String(tier.discount)}
                min="0"
                max="100"
                suffix="%"
                onInput={(e: any) =>
                  updateTier(
                    index,
                    "discount",
                    parseInt(e.target.value, 10) || 0,
                  )
                }
              />
              <s-text tone="subdued" variant="bodySm">
                Buy {tier.quantity}+ → {tier.discount}% off
              </s-text>
              {config.tiers.length > 1 && (
                <s-button
                  variant="tertiary"
                  tone="critical"
                  onClick={() => removeTier(index)}
                >
                  Remove
                </s-button>
              )}
            </s-stack>
          </s-box>
        ))}

        <s-button onClick={addTier}>+ Add Tier</s-button>
      </s-stack>
    </s-section>
  );
}
