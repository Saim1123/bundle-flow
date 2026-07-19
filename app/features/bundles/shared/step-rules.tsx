import type { BundleType, BundleConfig } from "~/types";
import { getDefaultConfig } from "~/utils/bundle";
import { FixedRulesStep } from "~/features/bundles/fixed/fixed-rules-step";
import { MixMatchRulesStep } from "~/features/bundles/mix-match/mix-match-rules-step";
import { BuyXGetYRulesStep } from "~/features/bundles/buy-x-get-y/buy-x-get-y-rules-step";
import { VolumeRulesStep } from "~/features/bundles/volume/volume-rules-step";
import { FbtRulesStep } from "~/features/bundles/frequently-bought/fbt-rules-step";

interface StepRulesProps {
  bundleType: BundleType;
  config: Partial<BundleConfig>;
  onChange: (config: BundleConfig) => void;
}

export function StepRules({ bundleType, config, onChange }: StepRulesProps) {
  // Merge saved config with defaults so all fields are populated
  const mergedConfig = { ...getDefaultConfig(bundleType), ...config } as BundleConfig;

  switch (bundleType) {
    case "FIXED":
      return (
        <FixedRulesStep
          config={mergedConfig as any}
          onChange={onChange}
        />
      );
    case "MIX_AND_MATCH":
      return (
        <MixMatchRulesStep
          config={mergedConfig as any}
          onChange={onChange}
        />
      );
    case "BUY_X_GET_Y":
      return (
        <BuyXGetYRulesStep
          config={mergedConfig as any}
          onChange={onChange}
        />
      );
    case "VOLUME":
      return (
        <VolumeRulesStep
          config={mergedConfig as any}
          onChange={onChange}
        />
      );
    case "FREQUENTLY_BOUGHT_TOGETHER":
      return (
        <FbtRulesStep
          config={mergedConfig as any}
          onChange={onChange}
        />
      );
  }
}
