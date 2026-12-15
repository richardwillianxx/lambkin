import { Suspense } from "react";
import { Outlet } from "react-router-dom";

import { AppSidebar } from "@/app/layouts/components/app-sidebar";
import { MobileBottomNav } from "@/app/layouts/components/mobile-bottom-nav";
import { MobileHeader } from "@/app/layouts/components/mobile-header";
import { PageContainer } from "@/components/shared/page-header";
import { DetailSkeleton } from "@/components/shared/query-states";

export function AppLayout() {
  return (
    <div className="min-h-screen bg-background">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:shadow"
      >
        Pular para o conteúdo
      </a>

      <div className="flex min-h-screen">
        <AppSidebar />

        <div className="min-w-0 flex-1">
          <MobileHeader />

          <main id="conteudo" className="pb-24 lg:pb-0">
            <Suspense
              fallback={
                <PageContainer>
                  <DetailSkeleton />
                </PageContainer>
              }
            >
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>

      <MobileBottomNav />
    </div>
  );
}
