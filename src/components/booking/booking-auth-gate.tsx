"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";

export function BookingAuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const fetchMe = useAuthStore((state) => state.fetchMe);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (!isHydrated) return;

    let active = true;
    void fetchMe().then(() => {
      if (!active) return;
      if (useAuthStore.getState().user) {
        setAuthorized(true);
        return;
      }

      const redirect = `${window.location.pathname}${window.location.search}`;
      router.replace(`/login?redirect=${encodeURIComponent(redirect)}`);
    });

    return () => {
      active = false;
    };
  }, [fetchMe, isHydrated, router]);

  if (!authorized) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" aria-label="Checking your login">
        <Loader2 className="size-6 animate-spin text-navy-400" />
      </div>
    );
  }

  return children;
}
