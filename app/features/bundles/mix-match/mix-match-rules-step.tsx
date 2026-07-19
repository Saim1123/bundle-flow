import type { MixMatchBundleConfig } from "~/types";

interface MixMatchRulesStepProps {
  config: MixMatchBundleConfig;
  onChange: (config: MixMatchBundleConfig) => void;
}

export function MixMatchRulesStep({
  config,
  onChange,
}: MixMatchRulesStepProps) {
  return (
    <s-section heading="Mix & Match Rules">
      <s-stack direction="block" gap="base">
        <s-paragraph>
          Customers choose from the product pool. Configure how many items they
          must select.
        </s-paragraph>

        <s-stack direction="inline" gap="base">
          <s-text-field
            label="Minimum Selections"
            type="number"
            value={String(config.minSelections)}
            min="1"
            helpText="Minimum number of products a customer must choose."
            onInput={(e: any) =>
              onChange({
                ...config,
                minSelections: parseInt(e.target.value, 10) || 1,
              })
            }
          />
          <s-text-field
            label="Maximum Selections"
            type="number"
            value={String(config.maxSelections)}
            min={String(config.minSelections)}
            helpText="Maximum number of products a customer can choose."
            onInput={(e: any) =>
              onChange({
                ...config,
                maxSelections: parseInt(e.target.value, 10) || 1,
              })
            }
          />
        </s-stack>

        <s-checkbox
          checked={config.allowDuplicates}
          onChange={(e: any) =>
            onChange({ ...config, allowDuplicates: e.target.checked })
          }
        >
          Allow customers to select the same product multiple times
        </s-checkbox>
      </s-stack>
    </s-section>
  );
}
