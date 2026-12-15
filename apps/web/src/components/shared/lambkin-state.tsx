import type { ReactNode } from "react";

import achievementImage from "@/assets/illustrations/states/lambkin-achievement.png";
import emptyImage from "@/assets/illustrations/states/lambkin-empty.png";
import forbiddenImage from "@/assets/illustrations/states/lambkin-forbidden.png";
import loadingImage from "@/assets/illustrations/states/lambkin-loading.png";
import notFoundImage from "@/assets/illustrations/states/lambkin-not-found.png";
import onboardingImage from "@/assets/illustrations/states/lambkin-onboarding.png";
import quizCompletedImage from "@/assets/illustrations/states/lambkin-quiz-completed.png";
import successImage from "@/assets/illustrations/states/lambkin-success.png";
import { cn } from "@/lib/utils";

const illustrations = {
  onboarding: onboardingImage,
  loading: loadingImage,
  empty: emptyImage,
  "not-found": notFoundImage,
  forbidden: forbiddenImage,
  success: successImage,
  "quiz-completed": quizCompletedImage,
  achievement: achievementImage,
} satisfies Record<string, string>;

type LambkinStateProps = {
  variant: keyof typeof illustrations;
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  compact?: boolean;
  className?: string;
};

export function LambkinState({
  variant,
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
          compact ? "size-40" : "size-52",
        )}
      >
        <div className="absolute inset-4 rounded-full bg-primary-soft blur-2xl" />

        <img
          src={illustrations[variant]}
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
