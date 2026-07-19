import { WIZARD_STEPS } from "~/lib/constants";

interface WizardProgressProps {
  currentStep: number;
}

export function WizardProgress({ currentStep }: WizardProgressProps) {
  return (
    <s-box padding-block-end="base">
      <s-stack direction="inline" gap="base" align="center">
        {WIZARD_STEPS.map((step) => {
          const isCompleted = currentStep > step.id;
          const isCurrent = currentStep === step.id;

          return (
            <s-stack
              key={step.id}
              direction="inline"
              gap="tight"
              align="center"
            >
              <s-box
                padding="tight"
                borderRadius="full"
                background={
                  isCompleted
                    ? "success"
                    : isCurrent
                      ? "highlight"
                      : "subdued"
                }
              >
                <s-text
                  variant="bodySm"
                  tone={isCompleted || isCurrent ? "base" : "subdued"}
                >
                  {isCompleted ? "✓" : step.id}
                </s-text>
              </s-box>
              <s-text
                variant="bodySm"
                tone={isCurrent ? "base" : "subdued"}
              >
                {step.title}
              </s-text>
              {step.id < WIZARD_STEPS.length && (
                <s-text tone="subdued">→</s-text>
              )}
            </s-stack>
          );
        })}
      </s-stack>
    </s-box>
  );
}
