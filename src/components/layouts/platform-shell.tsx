"use client";

import { useAuth } from "@/hooks/use-auth";
import { useMobile } from "@/hooks/use-mobile";
import { DesktopNav } from "@/components/layouts/desktop-nav";
import { MobileNav } from "@/components/layouts/mobile-nav";
import { TopBar } from "@/components/layouts/top-bar";

export function PlatformShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const { isMobile, isReady } = useMobile();

  if (isLoading || !isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00B8A9]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {isMobile ? (
        <div className="pb-16">
          <main className="p-4">{children}</main>
          <MobileNav />
        </div>
      ) : (
        <div className="flex">
          <DesktopNav />
          <div className="flex-1 flex flex-col min-h-screen">
            <TopBar />
            <main className="flex-1 p-8">{children}</main>
          </div>
        </div>
      )}
    </div>
  );
}
