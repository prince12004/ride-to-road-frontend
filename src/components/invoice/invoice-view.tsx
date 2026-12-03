"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api";
import { siteConfig } from "@/config/site";
import { formatDateTimeIST, formatINR } from "@/lib/utils";
import type { Invoice } from "@/types";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const money = (n: number) => (n < 0 ? `− ${formatINR(-n)}` : formatINR(n));

function Row({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 py-1 ${strong ? "text-sm font-extrabold" : ""}`}>
      <span className={strong ? "" : "text-neutral-600"}>{label}</span>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}

/**
 * Printable final invoice. Loads `endpoint` (customer or admin), and uses the
 * browser's "Save as PDF" for downloads.
 */
export function InvoiceView({ endpoint, backHref }: { endpoint: string; backHref: string }) {
  const [data, setData] = useState<Invoice | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<Invoice>(endpoint)
      .then((res) => {
        setData(res.data);
        // Becomes the default PDF file name.
        document.title = `${res.data.number} - ${siteConfig.name}`;
      })
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Could not load the invoice."));
  }, [endpoint]);

  if (error) {
    return (
      <div className="mx-auto max-w-md p-10 text-center">
        <p className="text-sm text-red-600">{error}</p>
        <Link href={backHref} className="mt-4 inline-block text-sm font-semibold underline">
          Go back
        </Link>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-neutral-400" />
      </div>
    );
  }

  const b = data.booking;
  return (
    <div className="min-h-screen bg-neutral-200 py-4 print:bg-white print:py-0 sm:py-6">
      <style>{`
        @page { size: A4; margin: 12mm; }
        @media print {
          html, body { background: #fff !important; }
          .inv-sheet { box-shadow: none !important; padding: 0 !important; max-width: none !important; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <div className="mx-auto mb-3 flex w-full max-w-[210mm] items-center gap-2 px-3 print:hidden">
        <Link href={backHref} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold">
          <ArrowLeft className="size-4" /> Back
        </Link>
        <button type="button" onClick={() => window.print()} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white">
          <Download className="size-4" /> Download / Print
        </button>
      </div>
      <p className="mx-auto mb-3 max-w-[210mm] px-3 text-right text-xs text-neutral-600 print:hidden">To download, choose &ldquo;Save as PDF&rdquo; as the printer.</p>

      <article className="inv-sheet mx-auto w-full max-w-[210mm] bg-white p-5 text-[12px] leading-snug text-black shadow-xl sm:p-[14mm]">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-4 border-black pb-3">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-compact.png" alt={data.company.name} className="h-12 w-auto" />
            <p className="mt-1 text-base font-extrabold">{data.company.name}</p>
            {data.company.address && <p className="max-w-xs">{data.company.address}</p>}
            <p>
              {data.company.phone || siteConfig.contact.phoneDisplay} · {data.company.email || siteConfig.contact.email}
            </p>
          </div>
          <div className="sm:text-right">
            <h1 className="text-2xl font-extrabold uppercase tracking-wide">Final Invoice</h1>
            <p className="mt-1">
              Invoice no: <b>{data.number}</b>
            </p>
            <p>
              Date: <b>{date(data.issuedAt)}</b>
            </p>
            <p>
              Booking ID: <b>{b.bookingId}</b>
            </p>
            {data.revised && <p className="mt-1 font-bold uppercase">Revised — charges updated after issue</p>}
          </div>
        </header>

        <section className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <h2 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">Billed to</h2>
            <p className="text-sm font-bold">{data.customer.name}</p>
            <p>+91 {data.customer.mobile}</p>
            {data.customer.email && <p className="break-all">{data.customer.email}</p>}
            {data.customer.address && <p>{data.customer.address}</p>}
          </div>
          <div>
            <h2 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">Trip</h2>
            <Row label="Car" value={`${b.car}${b.registrationNumber ? ` (${b.registrationNumber})` : ""}`} />
            <Row label="Pickup" value={`${formatDateTimeIST(b.pickupAt)} · ${b.pickup}`} />
            <Row label="Return" value={`${formatDateTimeIST(b.closedAt ?? b.dropAt)} · ${b.drop}`} />
            {(b.source || b.destination) && <Row label="Route" value={`${b.source || "—"} → ${b.destination || "—"}`} />}
            {b.kmDriven !== undefined && <Row label="Km driven" value={`${b.kmDriven} km (${b.includedKm} included)`} />}
            {!!b.kmAdjustment && <Row label="Km adjustment" value={`${b.kmAdjustment > 0 ? "+" : ""}${b.kmAdjustment} km`} />}
          </div>
        </section>

        <table className="mt-5 w-full border-collapse text-left">
          <thead>
            <tr className="border-y border-black text-[11px] uppercase tracking-wider">
              <th className="py-2">Description</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.lines.map((l, i) => (
              <tr key={i} className="border-b border-neutral-200">
                <td className="py-2 pr-3">{l.label}</td>
                <td className="whitespace-nowrap py-2 text-right font-semibold">{money(l.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-y-2 border-black text-sm font-extrabold">
              <td className="py-2">Total charges</td>
              <td className="py-2 text-right">{money(data.totalCharges)}</td>
            </tr>
          </tfoot>
        </table>

        <section className="mt-5 grid gap-5 sm:grid-cols-2 print:break-inside-avoid">
          <div>
            <h2 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">Payments received</h2>
            {data.payments.length ? (
              data.payments.map((p, i) => (
                <Row key={i} label={`${date(p.receivedAt)} · ${p.mode === "CASH" ? "Cash" : p.method?.replace(/_/g, " ") ?? "Online"}${p.reference ? ` (${p.reference})` : ""}`} value={formatINR(p.amount)} />
              ))
            ) : (
              <p className="text-neutral-600">{data.amountReceived ? "Online payment" : "No payment recorded."}</p>
            )}
            <div className="mt-1 border-t border-neutral-300 pt-1">
              <Row label="Total received" value={formatINR(data.amountReceived)} />
            </div>
          </div>
          <div>
            <h2 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">Settlement</h2>
            <Row label="Total charges" value={money(data.totalCharges)} />
            {data.deposit.collected > 0 && (
              <>
                <Row label="Security deposit (refundable)" value={formatINR(data.deposit.collected)} />
                {data.deposit.refunded !== undefined ? (
                  <>
                    <Row label={`Deposit refunded${data.deposit.refundedAt ? ` on ${date(data.deposit.refundedAt)}` : ""}`} value={formatINR(data.deposit.refunded)} />
                    <Row label="Deposit retained against dues" value={formatINR(data.deposit.retained ?? 0)} />
                  </>
                ) : (
                  <Row label="Deposit refund" value="Pending" />
                )}
              </>
            )}
            <div className="mt-1 border-t-2 border-black pt-1">
              {data.owedToCustomer > 0 ? <Row strong label="To be refunded to you" value={formatINR(data.owedToCustomer)} /> : <Row strong label="Balance due" value={formatINR(data.balanceDue)} />}
              {data.balanceDue === 0 && data.owedToCustomer === 0 && <p className="mt-1 text-right font-bold uppercase">Paid in full</p>}
            </div>
          </div>
        </section>

        <p className="mt-8 border-t border-neutral-300 pt-3 text-center text-[11px] text-neutral-600">
          This is a computer-generated invoice and needs no signature. Thank you for riding with {data.company.name}.
        </p>
      </article>
    </div>
  );
}
