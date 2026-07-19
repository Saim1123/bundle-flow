import type { BundleStatus } from "~/types";

interface StepGeneralInfoProps {
  name: string;
  description: string;
  status: BundleStatus;
  onChange: (field: "name" | "description" | "status", value: string) => void;
}

const STATUS_OPTIONS = [
  { label: "Draft", value: "DRAFT" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
];

export function StepGeneralInfo({
  name,
  description,
  status,
  onChange,
}: StepGeneralInfoProps) {
  return (
    <s-section heading="General Information">
      <s-stack direction="block" gap="base">
        <s-text-field
          label="Bundle Name"
          value={name}
          placeholder="e.g. Gaming Bundle"
          required
          helpText="This name will be visible to customers."
          onInput={(e: any) => onChange("name", e.target.value)}
        />
        <s-text-field
          label="Description"
          value={description}
          placeholder="Describe this bundle..."
          multiline={3}
          helpText="Optional description shown on the bundle page."
          onInput={(e: any) => onChange("description", e.target.value)}
        />
        <s-select
          label="Status"
          value={status}
          onChange={(e: any) => onChange("status", e.target.value)}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </s-select>
      </s-stack>
    </s-section>
  );
}
