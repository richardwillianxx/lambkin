import type { ReactNode } from "react";

import lambkinImage from "@/assets/illustrations/login/lambkin-welcome.png";
import { cn } from "@/lib/utils";

type LambkinStateProps = {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  compact?: boolean;
  className?: string;
};

export function LambkinState({
  eyebrow,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  className,
}: LambkinStateProps) {
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center text-center",
        compact ? "py-10" : "min-h-[70vh] py-12",
        className,
      )}
    >
      <div
        className={cn(
          "relative mb-6 flex items-center justify-center",
          compact ? "size-32" : "size-44",
        )}
      >
        <div className="absolute inset-4 rounded-full bg-primary-soft blur-2xl" />

        <img
          src={lambkinImage}
          alt=""
          className="relative z-10 h-full w-full object-contain"
        />
      </div>

      {eyebrow && (
        <p className="mb-2 text-sm font-medium text-primary">{eyebrow}</p>
      )}

      <h1
        className={cn(
          "max-w-xl font-semibold tracking-tight",
          compact ? "text-xl" : "text-3xl",
        )}
      >
        {title}
      </h1>

      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        {description}
      </p>

      {(action || secondaryAction) && (
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
