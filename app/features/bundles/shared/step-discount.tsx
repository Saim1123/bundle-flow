import type { DiscountType } from "~/types";

interface DiscountState {
  type: DiscountType;
  value: number;
}

interface StepDiscountProps {
  discount: DiscountState;
  onChange: (discount: DiscountState) => void;
}

const DISCOUNT_TYPE_OPTIONS = [
  { label: "Percentage Off", value: "PERCENTAGE" },
  { label: "Fixed Amount Off", value: "FIXED_AMOUNT" },
  { label: "Free (100% Off)", value: "FREE" },
];

export function StepDiscount({ discount, onChange }: StepDiscountProps) {
  const isFree = discount.type === "FREE";

  return (
    <s-section heading="Bundle Discount">
      <s-stack direction="block" gap="base">
        <s-select
          label="Discount Type"
          value={discount.type}
          onChange={(e: any) =>
            onChange({
              ...discount,
              type: e.target.value as DiscountType,
              value: e.target.value === "FREE" ? 100 : discount.value,
            })
          }
        >
          {DISCOUNT_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </s-select>

        {!isFree && (
          <s-text-field
            label={
              discount.type === "PERCENTAGE"
                ? "Discount Percentage"
                : "Discount Amount"
            }
            type="number"
            value={String(discount.value)}
            min="0"
            max={discount.type === "PERCENTAGE" ? "100" : undefined}
            suffix={discount.type === "PERCENTAGE" ? "%" : undefined}
            prefix={discount.type === "FIXED_AMOUNT" ? "$" : undefined}
            helpText={
              discount.type === "PERCENTAGE"
                ? "Enter a percentage between 0 and 100."
                : "Enter the fixed discount amount."
            }
            onInput={(e: any) =>
              onChange({
                ...discount,
                value: parseFloat(e.target.value) || 0,
              })
            }
          />
        )}

        {isFree && (
          <s-box padding="base" background="success-subdued" borderRadius="base">
            <s-text tone="success">
              This bundle will be completely free for customers.
            </s-text>
          </s-box>
        )}
      </s-stack>
    </s-section>
  );
}
