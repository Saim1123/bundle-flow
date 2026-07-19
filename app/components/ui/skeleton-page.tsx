interface SkeletonPageProps {
  rows?: number;
}

export function SkeletonPage({ rows = 5 }: SkeletonPageProps) {
  return (
    <s-page>
      <s-skeleton-display-text size="medium" />
      <s-box padding="base">
        <s-stack direction="block" gap="base">
          {Array.from({ length: rows }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton
            <s-skeleton-body-text key={i} lines={1} />
          ))}
        </s-stack>
      </s-box>
    </s-page>
  );
}
