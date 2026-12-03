"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { InvoiceView } from "@/components/invoice/invoice-view";
import { loginHref } from "@/lib/login-redirect";
import { useAuthStore } from "@/store/auth-store";

/** A customer's final invoice. Needs login; only the booking's owner can load it. */
export default function CustomerInvoicePage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const router = useRouter();
  const { user, isHydrated } = useAuthStore();

  useEffect(() => {
    if (isHydrated && !user) router.replace(loginHref(`/invoice/${bookingId}`));
  }, [isHydrated, user, router, bookingId]);

  if (!isHydrated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-neutral-400" />
      </div>
    );
  }
  return <InvoiceView endpoint={`/user/bookings/${bookingId}/invoice`} backHref={`/booking/${bookingId}`} />;
}
