import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Select nativo estilizado. Funciona direto com register() do React Hook Form
 * e é mais acessível no celular que um select customizado.
 */
export function NativeSelect({
  className,
  children,
  ...props
}: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-(--control-height-sm) w-full min-w-0 rounded-md border border-input bg-surface px-3 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
