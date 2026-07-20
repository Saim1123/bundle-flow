import { useState } from "react";
import type { BundleStatus, SelectedBundleImage } from "~/types";
import { BundleImageModal } from "~/components/ui/bundle-image-modal";

interface StepGeneralInfoProps {
  name: string;
  description: string;
  status: BundleStatus;
  coverImage: SelectedBundleImage | null;
  onChange: (field: "name" | "description" | "status", value: string) => void;
  onCoverImageChange: (image: SelectedBundleImage | null) => void;
}

const STATUS_OPTIONS: { label: string; value: BundleStatus }[] = [
  { label: "Draft", value: "DRAFT" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
];

export function StepGeneralInfo({
  name,
  description,
  status,
  coverImage,
  onChange,
  onCoverImageChange,
}: StepGeneralInfoProps) {
  const [imageModalOpen, setImageModalOpen] = useState(false);

  return (
    <>
      <s-section heading="General Information">
        <s-stack direction="block" gap="base">
          <s-text-field
            label="Bundle Name"
            value={name}
            placeholder="e.g. Gaming Bundle"
            required
            details="This name will be visible to customers."
            onInput={(e: any) => onChange("name", e.target.value)}
          />

          <s-text-area
            label="Description"
            value={description}
            placeholder="Describe this bundle..."
            details="Optional description shown on the bundle page."
            onInput={(e: any) => onChange("description", e.target.value)}
          />

          <s-select
            label="Status"
            value={status}
            onChange={(e: any) => onChange("status", e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <s-option
                key={opt.value}
                value={opt.value}
                {...(status === opt.value ? { selected: true } : {})}
              >
                {opt.label}
              </s-option>
            ))}
          </s-select>

          {/* ── Bundle Image ── */}
          <s-stack direction="block" gap="base">
            <s-text tone="neutral">Bundle Image</s-text>

            <s-stack direction="inline" gap="base">
              {/* Thumbnail preview or placeholder */}
              {coverImage ? (
                <s-thumbnail
                  src={coverImage.url}
                  alt={coverImage.altText || "Bundle image"}
                  size="large"
                />
              ) : (
                <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
                  <s-text tone="neutral">No image selected</s-text>
                </s-box>
              )}

              <s-stack direction="block" gap="base">
                <s-button
                  variant="secondary"
                  onClick={() => setImageModalOpen(true)}
                >
                  {coverImage ? "Change Image" : "Select Bundle Image"}
                </s-button>

                {coverImage && (
                  <s-button
                    variant="tertiary"
                    tone="critical"
                    onClick={() => onCoverImageChange(null)}
                  >
                    Remove
                  </s-button>
                )}
              </s-stack>
            </s-stack>

            {coverImage && (
              <s-text tone="neutral">
                {coverImage.altText || coverImage.id.split("/").pop()}
              </s-text>
            )}
          </s-stack>

        </s-stack>
      </s-section>

      <BundleImageModal
        open={imageModalOpen}
        selectedImage={coverImage}
        onConfirm={(img) => {
          onCoverImageChange(img);
          setImageModalOpen(false);
        }}
        onCancel={() => setImageModalOpen(false)}
      />
    </>
  );
}
