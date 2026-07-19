import { WIZARD_STEPS } from "~/lib/constants";

interface WizardProgressProps {
  currentStep: number;
}

export function WizardProgress({ currentStep }: WizardProgressProps) {
  return (
    <s-box padding-block-end="base">
      <s-stack direction="inline" gap="base" alignItems="center">
        {WIZARD_STEPS.map((step) => {
          const isCompleted = currentStep > step.id;
          const isCurrent = currentStep === step.id;

          return (
            <s-stack
              key={step.id}
              direction="inline"
              gap="small"
              alignItems="center"
            >
              <s-box
                padding="small"
                borderRadius="large"
                background={
                  isCompleted
                    ? "strong"
                    : isCurrent
                      ? "transparent"
                      : "subdued"
                }
              >
                <s-text tone={isCompleted || isCurrent ? "success" : "auto"}>
                  {isCompleted ? "✓" : step.id}
                </s-text>
              </s-box>
              <s-text tone={isCurrent ? "success" : "auto"}>
                {step.title}
              </s-text>
              {step.id < WIZARD_STEPS.length && (
                <s-text>→</s-text>
              )}
            </s-stack>
          );
        })}
      </s-stack>
    </s-box>
  );
}
