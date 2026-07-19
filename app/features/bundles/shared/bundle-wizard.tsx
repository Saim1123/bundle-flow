import { useState, useRef, useEffect } from "react";
import { useFetcher } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import type { WizardFormState, BundleType } from "~/types";
import { getDefaultConfig } from "~/utils/bundle";
import { WIZARD_STEPS } from "~/lib/constants";
import { WizardProgress } from "./wizard-progress";
import { StepBundleType } from "./step-bundle-type";
import { StepGeneralInfo } from "./step-general-info";
import { StepProducts } from "./step-products";
import { StepRules } from "./step-rules";
import { StepDiscount } from "./step-discount";
import { StepPreview } from "./step-preview";

interface BundleWizardProps {
  initialState?: Partial<WizardFormState>;
  bundleId?: string;
  /** Override the form action URL. Defaults to /app/bundles/new or /app/bundles/:id/edit */
  actionPath?: string;
  /** Extra intent field sent with the form, useful when posting to a multi-action route */
  actionIntent?: string;
  onSuccess?: (bundleId: string) => void;
}

const defaultFormState: WizardFormState = {
  type: null,
  name: "",
  description: "",
  status: "DRAFT",
  items: [],
  collections: [],
  config: {},
  discount: {
    type: "PERCENTAGE",
    value: 0,
  },
  coverImage: null,
};

export function BundleWizard({
  initialState,
  bundleId,
  actionPath,
  actionIntent,
  onSuccess,
}: BundleWizardProps) {
  const [step, setStep] = useState(1);
  const [formState, setFormState] = useState<WizardFormState>({
    ...defaultFormState,
    ...initialState,
  });
  const fetcher = useFetcher<{ bundleId?: string; error?: string }>();
  const shopify = useAppBridge();
  const isEditing = Boolean(bundleId);
  const isSubmitting = fetcher.state !== "idle";
  // Prevent the success handler from firing on every re-render after submission
  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      fetcher.data?.bundleId &&
      !fetcher.data?.error &&
      handledRef.current !== fetcher.data.bundleId
    ) {
      handledRef.current = fetcher.data.bundleId;
      // Only show toast if no external onSuccess handler (it handles its own toast)
      if (!actionIntent) {
        shopify.toast.show(
          isEditing ? "Bundle updated successfully!" : "Bundle created successfully!",
        );
      }
      onSuccess?.(fetcher.data.bundleId);
    }

    if (fetcher.data?.error) {
      shopify.toast.show(fetcher.data.error, { isError: true });
    }
  }, [fetcher.data]);

  function updateField<K extends keyof WizardFormState>(
    key: K,
    value: WizardFormState[K],
  ) {
    setFormState((prev) => ({ ...prev, [key]: value }));
  }

  function handleTypeSelect(type: BundleType) {
    setFormState((prev) => ({
      ...prev,
      type,
      config: getDefaultConfig(type),
    }));
  }

  function canProceed(): boolean {
    switch (step) {
      case 1:
        return formState.type !== null;
      case 2:
        return formState.name.trim().length > 0;
      case 3:
        // Volume and Mix & Match can use collections
        if (
          formState.type === "VOLUME" ||
          formState.type === "MIX_AND_MATCH"
        ) {
          return true;
        }
        return formState.items.length > 0;
      default:
        return true;
    }
  }

  function handleNext() {
    if (step < WIZARD_STEPS.length) setStep((s) => s + 1);
  }

  function handleBack() {
    if (step > 1) setStep((s) => s - 1);
  }

  function handleSubmit() {
    if (!formState.type) return;

    const payload: Record<string, string> = {
      name: formState.name,
      description: formState.description,
      type: formState.type,
      status: formState.status,
      config: JSON.stringify(formState.config),
      items: JSON.stringify(
        formState.items.map((p, idx) => ({
          productId: p.id,
          variantId: p.selectedVariantId ?? null,
          quantity: p.quantity,
          position: idx,
          isReward: p.isReward ?? false,
        })),
      ),
      collections: JSON.stringify(
        formState.collections.map((c, idx) => ({
          collectionId: c.id,
          position: idx,
        })),
      ),
      discount: JSON.stringify(formState.discount),
      // Prefer the explicitly chosen cover image; fall back to first product image
      coverImageUrl:
        formState.coverImage?.url ??
        formState.items[0]?.featuredImage?.url ??
        "",
      coverImageId: formState.coverImage?.id ?? "",
      coverImageAlt: formState.coverImage?.altText ?? "",
    };

    // Include intent if provided (for multi-action routes)
    if (actionIntent) {
      payload.intent = actionIntent;
    }

    const defaultAction = isEditing
      ? `/app/bundles/${bundleId}/edit`
      : "/app/bundles/new";

    fetcher.submit(payload, {
      method: "POST",
      action: actionPath ?? defaultAction,
    });
  }

  const isLastStep = step === WIZARD_STEPS.length;

  return (
    <s-stack direction="block" gap="base">
      <WizardProgress currentStep={step} />

      {/* Step Content */}
      {step === 1 && (
        <StepBundleType
          selected={formState.type}
          onChange={handleTypeSelect}
        />
      )}

      {step === 2 && (
        <StepGeneralInfo
          name={formState.name}
          description={formState.description}
          status={formState.status}
          coverImage={formState.coverImage}
          onChange={(field, value) => updateField(field as any, value as any)}
          onCoverImageChange={(image) => updateField("coverImage", image)}
        />
      )}

      {step === 3 && formState.type && (
        <StepProducts
          bundleType={formState.type}
          products={formState.items}
          onChange={(products) => updateField("items", products)}
        />
      )}

      {step === 4 && formState.type && (
        <StepRules
          bundleType={formState.type}
          config={formState.config}
          onChange={(config) => updateField("config", config)}
        />
      )}

      {step === 5 && (
        <StepDiscount
          discount={formState.discount}
          onChange={(discount) => updateField("discount", discount)}
        />
      )}

      {step === 6 && <StepPreview formState={formState} />}

      {/* Navigation */}
      <s-stack direction="inline" gap="base">
        {step > 1 && (
          <s-button variant="secondary" onClick={handleBack}>
            Back
          </s-button>
        )}
        {!isLastStep ? (
          <s-button
            variant="primary"
            disabled={!canProceed()}
            onClick={handleNext}
          >
            Next
          </s-button>
        ) : (
          <s-button
            variant="primary"
            disabled={isSubmitting}
            onClick={handleSubmit}
            {...(isSubmitting ? { loading: true } : {})}
          >
            {isEditing ? "Save Changes" : "Create Bundle"}
          </s-button>
        )}
      </s-stack>

      {fetcher.data?.error && (
        <s-banner tone="critical">
          {fetcher.data.error}
        </s-banner>
      )}
    </s-stack>
  );
}
