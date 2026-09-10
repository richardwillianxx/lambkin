import type { ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type FormSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

export function FormSection({
  title,
  description,
  children,
}: FormSectionProps) {
  return (
    <Card className="border-border/80 shadow-[var(--shadow-card)]">
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>

        {description && (
          <p className="text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        )}
      </CardHeader>

      <CardContent>{children}</CardContent>
    </Card>
  );
}
