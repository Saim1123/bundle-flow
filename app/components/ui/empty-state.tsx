interface EmptyStateProps {
  heading: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  image?: string;
}

export function EmptyState({
  heading,
  description,
  action,
  image,
}: EmptyStateProps) {
  return (
    <s-empty-state heading={heading} image={image}>
      {description && <s-paragraph>{description}</s-paragraph>}
      {action && (
        <s-button slot="primary-action" onClick={action.onClick}>
          {action.label}
        </s-button>
      )}
    </s-empty-state>
  );
}
