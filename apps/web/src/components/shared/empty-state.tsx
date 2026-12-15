import type { ReactNode } from "react";

import { LambkinState } from "@/components/shared/lambkin-state";

type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <LambkinState
      variant="empty"
      compact
      title={title}
      description={description}
      action={action}
    />
  );
}
