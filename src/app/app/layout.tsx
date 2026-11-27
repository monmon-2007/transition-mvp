"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { DashboardProvider, useDashboard } from "@/lib/dashboard/DashboardContext";
import { clearUserLocalStorage } from "@/lib/userStorage";
import { AppShell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";

function AppContent({ children }: { children: React.ReactNode }) {
  const { intake, loading, loadError, retryLoad } = useDashboard();

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading your plan">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      </div>
    );
  }

  if (loadError && !intake) {
    return (
      <div role="alert" className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <p className="text-sm font-medium text-foreground">{loadError}</p>
        <Button onClick={retryLoad}>Try again</Button>
      </div>
    );
  }

  return (
    <>
      {loadError && (
        <Alert variant="warning" className="mb-6">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{loadError}</span>
            <Button variant="link" onClick={retryLoad}>Try again</Button>
          </AlertDescription>
        </Alert>
      )}
      {children}
    </>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const router = useRouter();
  const user = {
    name: session?.user?.name || session?.user?.email || "You",
    email: session?.user?.email ?? undefined,
  };

  const handleSignOut = async () => {
    // Remove this user's drafts and cached data so the next person on this browser can't see them.
    clearUserLocalStorage();
    await signOut({ redirect: false });
    router.push("/");
  };

  return (
    <DashboardProvider>
      <AppShell user={user} onSignOut={handleSignOut}>
        <AppContent>{children}</AppContent>
      </AppShell>
    </DashboardProvider>
  );
}
