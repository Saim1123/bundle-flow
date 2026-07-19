import { WIZARD_STEPS } from "~/lib/constants";

interface WizardProgressProps {
  currentStep: number;
}

export function WizardProgress({ currentStep }: WizardProgressProps) {
  return (
    <s-box padding-block-end="base">
      <s-stack direction="inline" gap="base" alignItems="center">
        {WIZARD_STEPS.map((step, index) => {
          const isCompleted = currentStep > step.id;

          return (
            <div key={index} style={{ display: "flex", gap: "4px" }}>
              <s-icon
                type={isCompleted ? "toggle-on" : "toggle-off"}
                tone={isCompleted ? "success" : "auto"}
              />
              <s-text tone={isCompleted ? "success" : "auto"}>
                {step.title}
              </s-text>
            </div>
          );
        })}
      </s-stack>
    </s-box>
  );
}
