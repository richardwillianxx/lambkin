import { UserMenu } from "@/app/layouts/components/user-menu";
import { toast } from "sonner";
import { Bell } from "lucide-react";

import { Button } from "@/components/ui/button";

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b bg-background/90 px-4 backdrop-blur lg:hidden">
      <div className="flex items-center gap-2.5">
        <div className="relative flex size-8 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-white">
          L
          <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-brand-200" />
        </div>

        <span className="font-semibold tracking-tight">Lambkin</span>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notificações"
          onClick={() => toast.info("Nenhuma notificação nesta demonstração.")}
        >
          <Bell className="size-[18px]" />
        </Button>

        <UserMenu compact />
      </div>
    </header>
  );
}
