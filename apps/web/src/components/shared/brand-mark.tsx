import { cn } from "@/lib/utils";

export function BrandMark({
  size = "default",
  withName = true,
  className,
}: {
  size?: "sm" | "default" | "lg";
  withName?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "relative flex items-center justify-center rounded-2xl bg-primary font-semibold text-primary-foreground shadow-sm",
          size === "sm" && "size-8 rounded-xl text-sm",
          size === "default" && "size-10",
          size === "lg" && "size-11 rounded-full text-lg",
        )}
      >
        L
        <span
          className={cn(
            "absolute -top-0.5 -right-0.5 rounded-full bg-brand-200",
            size === "sm" ? "size-2" : "size-2.5",
          )}
        />
      </div>
      {withName && (
        <span
          className={cn(
            "font-semibold tracking-tight",
            size === "lg" ? "text-xl" : "text-lg",
          )}
        >
          Lambkin
        </span>
      )}
    </div>
  );
}
