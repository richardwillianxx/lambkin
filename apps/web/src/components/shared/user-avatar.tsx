import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const palette = [
  "bg-brand-100 text-brand-500",
  "bg-primary-soft text-primary",
  "bg-brand-200 text-brand-500",
  "bg-secondary text-secondary-foreground",
  "bg-accent text-accent-foreground",
];

type UserAvatarProps = {
  name: string | null | undefined;
  /** Usado para escolher uma cor estável por pessoa. */
  seed?: number;
  size?: "sm" | "default" | "lg";
  className?: string;
};

export function UserAvatar({
  name,
  seed = 0,
  size = "default",
  className,
}: UserAvatarProps) {
  return (
    <Avatar
      className={cn(
        size === "sm" && "size-7",
        size === "default" && "size-10",
        size === "lg" && "size-16",
        className,
      )}
    >
      <AvatarFallback
        className={cn(
          "font-semibold",
          size === "sm" && "text-[11px]",
          size === "lg" && "text-xl",
          palette[Math.abs(seed) % palette.length],
        )}
      >
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
