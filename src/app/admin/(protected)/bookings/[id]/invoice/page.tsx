"use client";

import { useParams } from "next/navigation";
import { InvoiceView } from "@/components/invoice/invoice-view";

export default function AdminInvoicePage() {
  const { id } = useParams<{ id: string }>();
  return <InvoiceView endpoint={`/admin/bookings/${id}/invoice`} backHref={`/admin/bookings/${id}`} />;
}
