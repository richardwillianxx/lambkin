import { Outlet } from "react-router-dom";

import { AppSidebar } from "@/app/layouts/components/app-sidebar";
import { MobileBottomNav } from "@/app/layouts/components/mobile-bottom-nav";
import { MobileHeader } from "@/app/layouts/components/mobile-header";

export function AppLayout() {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen">
        <AppSidebar />

        <div className="min-w-0 flex-1">
          <MobileHeader />

          <main className="pb-24 lg:pb-0">
            <Outlet />
          </main>
        </div>
      </div>

      <MobileBottomNav />
    </div>
  );
}
