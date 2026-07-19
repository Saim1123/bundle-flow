import type { BundleType } from "~/types";
import {
  BUNDLE_TYPE_LABELS,
  BUNDLE_TYPE_DESCRIPTIONS,
} from "~/lib/constants";
import { getBundleTypeIcon } from "~/utils/bundle";

interface StepBundleTypeProps {
  selected: BundleType | null;
  onChange: (type: BundleType) => void;
}

const BUNDLE_TYPES: BundleType[] = [
  "FIXED",
  "MIX_AND_MATCH",
  "BUY_X_GET_Y",
  "VOLUME",
  "FREQUENTLY_BOUGHT_TOGETHER",
];

export function StepBundleType({ selected, onChange }: StepBundleTypeProps) {
  return (
    <s-section heading="Choose Bundle Type">
      <s-paragraph>
        Select the type of bundle you want to create. Each type has its own
        configuration options.
      </s-paragraph>
      <s-stack direction="block" gap="base">
        {BUNDLE_TYPES.map((type) => (
          <div onClick={() => onChange(type)} style={{ cursor: "pointer" }}>
            <s-box
              key={type}
              padding="base"
              borderWidth="base"
              borderRadius="base"
              background="subdued"
            >
              <s-stack direction="inline" gap="base">
                {/* Radio indicator */}
                <div
                  style={{
                    flexShrink: 0,
                    marginTop: "2px",
                    width: "18px",
                    height: "18px",
                    borderRadius: "50%",
                    border: `2px solid ${selected === type ? "var(--p-color-border-interactive-active, #303030)" : "var(--p-color-border, #8c9196)"}`,
                    backgroundColor: selected === type
                      ? "var(--p-color-border-interactive-active, #303030)"
                      : "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "all 0.15s ease",
                  }}
                >
                  {selected === type && (
                    <div
                      style={{
                        width: "6px",
                        height: "6px",
                        borderRadius: "50%",
                        backgroundColor: "#ffffff",
                      }}
                    />
                  )}
                </div>

                {/* Label + description */}
                <s-stack direction="block" gap="none">
                  <s-heading>
                    {BUNDLE_TYPE_LABELS[type]}
                  </s-heading>
                  <s-text color="subdued">
                    {BUNDLE_TYPE_DESCRIPTIONS[type]}
                  </s-text>
                </s-stack>
              </s-stack>
            </s-box>
          </div>
        ))}
      </s-stack>
    </s-section>
  );
}
