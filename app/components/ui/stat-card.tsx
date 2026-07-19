interface StatCardProps {
  title: string;
  value: string | number;
  helpText?: string;
  trend?: {
    value: number;
    direction: "up" | "down";
  };
}

export function StatCard({ title, value, helpText, trend }: StatCardProps) {
  return (
    <s-box
      padding="base"
      borderWidth="base"
      borderRadius="base"
      background="default"
    >
      <s-stack direction="block" gap="tight">
        <s-text tone="subdued" variant="bodySm">
          {title}
        </s-text>
        <s-text variant="headingXl" as="p">
          {value}
        </s-text>
        {helpText && (
          <s-text tone="subdued" variant="bodySm">
            {helpText}
          </s-text>
        )}
        {trend && (
          <s-text
            tone={trend.direction === "up" ? "success" : "critical"}
            variant="bodySm"
          >
            {trend.direction === "up" ? "↑" : "↓"} {Math.abs(trend.value)}%
          </s-text>
        )}
      </s-stack>
    </s-box>
  );
}
