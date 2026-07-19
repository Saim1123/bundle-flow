import type { FixedBundleConfig } from "~/types";

interface FixedRulesStepProps {
  config: FixedBundleConfig;
  onChange: (config: FixedBundleConfig) => void;
}

export function FixedRulesStep({ config, onChange }: FixedRulesStepProps) {
  return (
    <s-section heading="Fixed Bundle Rules">
      <s-stack direction="block" gap="base">
        <s-paragraph>
          A fixed bundle contains a predefined set of products. Customers
          purchase the complete bundle as configured.
        </s-paragraph>
        <s-checkbox
          label="Allow customers to change product quantities"
          checked={config.allowQuantityChange}
          onChange={(e: any) =>
            onChange({
              ...config,
              allowQuantityChange: e.target.checked,
            })
          }
        />
      </s-stack>
    </s-section>
  );
}
