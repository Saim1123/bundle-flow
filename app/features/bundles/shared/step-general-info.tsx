import { useState } from "react";
import type { BundleStatus, SelectedBundleImage } from "~/types";
import { BundleImageModal } from "~/components/ui/bundle-image-modal";

interface StepGeneralInfoProps {
  name: string;
  description: string;
  status: BundleStatus;
  coverImage: SelectedBundleImage | null;
  onChange: (
    field: "name" | "description" | "status",
    value: string,
  ) => void;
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
          <div>
            <p
              style={{
                margin: "0 0 6px",
                fontSize: "14px",
                fontWeight: 550,
                color: "var(--p-color-text, #303030)",
              }}
            >
              Bundle Image
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                flexWrap: "wrap",
              }}
            >
              {/* Thumbnail or placeholder */}
              {coverImage ? (
                <div
                  style={{
                    width: "80px",
                    height: "80px",
                    borderRadius: "var(--p-border-radius-200, 8px)",
                    overflow: "hidden",
                    border:
                      "1px solid var(--p-color-border-subdued, #e1e3e5)",
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={coverImage.url}
                    alt={coverImage.altText || "Bundle image"}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                </div>
              ) : (
                <div
                  aria-label="No image selected"
                  style={{
                    width: "80px",
                    height: "80px",
                    borderRadius: "var(--p-border-radius-200, 8px)",
                    border:
                      "2px dashed var(--p-color-border, #8c9196)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background:
                      "var(--p-color-bg-surface-secondary, #f9fafb)",
                    flexShrink: 0,
                    fontSize: "28px",
                    opacity: 0.5,
                  }}
                >
                  🖼️
                </div>
              )}

              {/* Action buttons */}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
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
                    Remove Image
                  </s-button>
                )}
              </div>
            </div>

            {coverImage && (
              <p
                style={{
                  margin: "6px 0 0",
                  fontSize: "12px",
                  color: "var(--p-color-text-secondary, #616161)",
                }}
              >
                {coverImage.altText || coverImage.id.split("/").pop()}
              </p>
            )}
          </div>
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
