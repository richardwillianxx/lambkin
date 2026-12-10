import { Mail, MessageCircle } from "lucide-react";

import type { VerificationChannel } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const options: {
  value: VerificationChannel;
  label: string;
  icon: typeof Mail;
}[] = [
  { value: "EMAIL", label: "E-mail", icon: Mail },
  { value: "WHATSAPP", label: "WhatsApp", icon: MessageCircle },
];

export function ChannelPicker({
  value,
  onChange,
}: {
  value: VerificationChannel;
  onChange: (value: VerificationChannel) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Onde receber o código"
      className="grid grid-cols-2 gap-3"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition-colors",
            value === option.value
              ? "border-primary bg-primary-soft text-primary"
              : "border-border bg-surface hover:bg-muted",
          )}
        >
          <option.icon className="size-4" />
          {option.label}
        </button>
      ))}
    </div>
  );
}
