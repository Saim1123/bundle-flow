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
          <s-number-field
            label="Minimum Selections"
            value={String(config.minSelections)}
            min={1}
            details="Minimum number of products a customer must choose."
            onInput={(e: any) =>
              onChange({
                ...config,
                minSelections: parseInt(e.target.value, 10) || 1,
              })
            }
          />
          <s-number-field
            label="Maximum Selections"
            value={String(config.maxSelections)}
            min={config.minSelections}
            details="Maximum number of products a customer can choose."
            onInput={(e: any) =>
              onChange({
                ...config,
                maxSelections: parseInt(e.target.value, 10) || 1,
              })
            }
          />
        </s-stack>

        <s-checkbox
          label="Allow customers to select the same product multiple times"
          checked={config.allowDuplicates}
          onChange={(event: Event) => {
            const checkbox = event.currentTarget as HTMLInputElement;

            onChange({
              ...config,
              allowDuplicates: checkbox.checked,
            });
          }}
        />
      </s-stack>
    </s-section>
  );
}
