import type { FrequentlyBoughtConfig } from "~/types";

interface FbtRulesStepProps {
  config: FrequentlyBoughtConfig;
  onChange: (config: FrequentlyBoughtConfig) => void;
}

export function FbtRulesStep({ config, onChange }: FbtRulesStepProps) {
  return (
    <s-section heading="Frequently Bought Together Rules">
      <s-stack direction="block" gap="base">
        <s-paragraph>
          These products are shown as a recommended combination. Customers can
          add all of them to their cart with a single click.
        </s-paragraph>

        <s-checkbox
          checked={config.allowPartialSelection}
          onChange={(e: any) =>
            onChange({
              ...config,
              allowPartialSelection: e.target.checked,
            })
          }
        >
          Allow customers to deselect individual products before adding to cart
        </s-checkbox>
      </s-stack>
    </s-section>
  );
}
