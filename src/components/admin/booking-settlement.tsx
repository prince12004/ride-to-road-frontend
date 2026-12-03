"use client";

/**
 * Admin booking adjustments: source & destination, km correction,
 * damage and challan details, and the security deposit refund.
 */
import { useState } from "react";
import { Check, Gauge, Loader2, Pencil, Plus, ShieldCheck, Trash2, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { apiFetch, ApiClientError } from "@/lib/api";
import { toast } from "@/store/toast-store";
import { formatINR, istDateInput } from "@/lib/utils";
import type { AdminBookingDetail, BookingSummary } from "@/types";

interface Props {
  booking: AdminBookingDetail;
  onSaved: () => void;
}

const selectClass = "mt-1.5 h-11 w-full rounded-xl border border-navy-200 bg-white px-3 text-sm text-navy-900";
const wholeNumber = (v: string) => /^\d+$/.test(v.trim());
const showDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const todayInput = () => istDateInput(new Date().toISOString());

/** Sends one change to the booking, shows the result, reloads the page data. */
function useBookingAction(booking: AdminBookingDetail, onSaved: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (path: string, method: string, body: unknown, success: string) => {
    setError("");
    setBusy(true);
    try {
      await apiFetch(`/admin/bookings/${booking._id}${path}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      toast({ title: success, variant: "success" });
      onSaved();
      return true;
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not save. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}

const ErrorText = ({ children }: { children: string }) => (children ? <p className="mt-2 text-sm text-red-600">{children}</p> : null);

// ---------------------------------------------------------------- Source & destination

export function TripRouteEditor({ booking, onSaved }: Props) {
  const [editing, setEditing] = useState(false);
  const [from, setFrom] = useState(booking.tripFrom ?? "");
  const [to, setTo] = useState(booking.tripTo ?? "");
  const { busy, error, run } = useBookingAction(booking, onSaved);

  const open = () => {
    setFrom(booking.tripFrom ?? "");
    setTo(booking.tripTo ?? "");
    setEditing(true);
  };
  const save = async () => {
    if (await run("", "PATCH", { tripFrom: from, tripTo: to }, "Source & destination saved")) setEditing(false);
  };

  return (
    <div className="col-span-2 rounded-2xl border border-navy-100 p-3">
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="trip-from">Source</Label>
              <Input id="trip-from" className="mt-1.5" maxLength={120} value={from} onChange={(e) => setFrom(e.target.value)} placeholder="e.g. Sector 62, Noida" autoFocus />
            </div>
            <div>
              <Label htmlFor="trip-to">Destination</Label>
              <Input id="trip-to" className="mt-1.5" maxLength={120} value={to} onChange={(e) => setTo(e.target.value)} placeholder="e.g. Jaipur, Rajasthan" />
            </div>
          </div>
          <ErrorText>{error}</ErrorText>
          <div className="mt-3 flex gap-2">
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Save
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div className="grid flex-1 grid-cols-2 gap-3">
            <div>
              <dt className="text-navy-400">Source</dt>
              <dd className="font-semibold text-navy-900">{booking.tripFrom || <span className="font-normal text-navy-400">Not set</span>}</dd>
            </div>
            <div>
              <dt className="text-navy-400">Destination</dt>
              <dd className="font-semibold text-navy-900">{booking.tripTo || <span className="font-normal text-navy-400">Not set</span>}</dd>
            </div>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={open}>
            <Pencil className="size-3.5" /> Edit
          </Button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- KM adjustment

export function KmAdjustmentCard({ booking, summary, onSaved }: Props & { summary: BookingSummary }) {
  const current = booking.kmAdjustment;
  const [sign, setSign] = useState<1 | -1>(current && current.km < 0 ? -1 : 1);
  const [km, setKm] = useState(current ? String(Math.abs(current.km)) : "");
  const [reason, setReason] = useState(current?.reason ?? "");
  const { busy, error, setError, run } = useBookingAction(booking, onSaved);
  if (booking.status === "CANCELLED") return null;

  const value = wholeNumber(km) ? sign * Number(km) : 0;
  const closure = booking.closure;
  const preview = closure ? Math.round(Math.max(0, closure.kmDriven + value - closure.includedKm) * summary.extraKmRate) : null;

  const save = () => {
    if (!wholeNumber(km) || Number(km) === 0) return setError("Enter the number of km to add or remove.");
    if (reason.trim().length < 3) return setError("Give a reason for the adjustment.");
    return run("/km-adjustment", "PUT", { km: value, reason: reason.trim() }, "KM adjustment saved");
  };
  const clear = async () => {
    if (await run("/km-adjustment", "PUT", { km: 0 }, "KM adjustment removed")) {
      setKm("");
      setReason("");
    }
  };

  return (
    <Card className="p-6">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
        <Gauge className="size-5 text-brand-deep" /> Kilometer Adjustment
      </h2>
      <p className="mt-1 text-sm text-navy-500">
        {current ? (
          <>
            Current: <b className="text-navy-900">{current.km > 0 ? "+" : ""}{current.km} km</b> — {current.reason}
          </>
        ) : (
          "Add or waive km before extra-km charges are calculated."
        )}
      </p>
      <div className="mt-3 flex gap-2">
        <div className="flex overflow-hidden rounded-xl border border-navy-200" role="group" aria-label="Add or subtract km">
          {([1, -1] as const).map((s) => (
            <button key={s} type="button" aria-pressed={sign === s} onClick={() => setSign(s)} className={`w-11 text-lg font-bold ${sign === s ? "bg-navy-900 text-white" : "bg-white text-navy-500"}`}>
              {s > 0 ? "+" : "−"}
            </button>
          ))}
        </div>
        <Input inputMode="numeric" aria-label="Kilometres" placeholder="km" value={km} onChange={(e) => setKm(e.target.value.trim())} />
      </div>
      <Input className="mt-2" aria-label="Reason" placeholder="Reason, e.g. odometer error" value={reason} onChange={(e) => setReason(e.target.value)} />
      <p className="mt-2 text-xs text-navy-500">
        {preview !== null && closure
          ? `Extra km charge: ${formatINR(closure.extraKmCharge)} → ${formatINR(preview)} (updates the booking total).`
          : "Applied when you close the booking."}
      </p>
      <ErrorText>{error}</ErrorText>
      <div className="mt-3 flex gap-2">
        <Button type="button" size="sm" onClick={save} disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Save adjustment
        </Button>
        {current && (
          <Button type="button" size="sm" variant="outline" onClick={clear} disabled={busy}>
            Remove
          </Button>
        )}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- Damage & challan

function ItemList({ items, onRemove, busy }: { items: { id: string; title: string; sub: string; amount: number }[]; onRemove: (id: string, title: string) => void; busy: boolean }) {
  if (!items.length) return null;
  return (
    <ul className="mt-3 divide-y divide-navy-100 rounded-2xl border border-navy-100">
      {items.map((i) => (
        <li key={i.id} className="flex items-center justify-between gap-3 p-3 text-sm">
          <div className="min-w-0">
            <p className="break-words font-semibold text-navy-900">{i.title}</p>
            <p className="text-xs text-navy-400">{i.sub}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="font-bold text-navy-900">{formatINR(i.amount)}</span>
            <button type="button" disabled={busy} onClick={() => onRemove(i.id, i.title)} aria-label={`Remove ${i.title}`} className="grid size-8 place-items-center rounded-full text-red-500 hover:bg-red-50 disabled:opacity-40">
              <Trash2 className="size-4" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DamageCard({ booking, onSaved }: Props) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const { busy, error, setError, run } = useBookingAction(booking, onSaved);
  const items = booking.damages ?? [];
  const locked = booking.status === "CANCELLED";
  if (locked && !items.length) return null;

  const add = async () => {
    if (description.trim().length < 3) return setError("Enter the party description of the damage.");
    if (!wholeNumber(amount) || Number(amount) === 0) return setError("Enter the damage amount in whole rupees.");
    if (await run("/damages", "POST", { partyDescription: description.trim(), amount: Number(amount) }, "Damage added")) {
      setDescription("");
      setAmount("");
    }
  };

  return (
    <Card className="p-6">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
        <TriangleAlert className="size-5 text-amber-600" /> Damage Details
      </h2>
      <ItemList
        busy={busy}
        items={items.map((d) => ({ id: d._id, title: d.partyDescription, sub: `Added ${showDate(d.createdAt)}`, amount: d.amount }))}
        onRemove={(id, title) => confirm(`Remove damage "${title}"?`) && run(`/damages/${id}`, "DELETE", undefined, "Damage removed")}
      />
      {!locked && (
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_9rem_auto] sm:items-end">
          <div>
            <Label htmlFor="damage-desc">Party description</Label>
            <Input id="damage-desc" className="mt-1.5" maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Front bumper scratch" />
          </div>
          <div>
            <Label htmlFor="damage-amount">Damage amount (₹)</Label>
            <Input id="damage-amount" className="mt-1.5" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.trim())} />
          </div>
          <Button type="button" onClick={add} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add
          </Button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}

export function ChallanCard({ booking, onSaved }: Props) {
  const [number, setNumber] = useState("");
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState("");
  const { busy, error, setError, run } = useBookingAction(booking, onSaved);
  const items = booking.challans ?? [];
  const locked = booking.status === "CANCELLED";
  if (locked && !items.length) return null;

  const add = async () => {
    if (!/^[A-Za-z0-9/-]{4,40}$/.test(number.trim())) return setError("Enter a valid challan number.");
    if (!date) return setError("Enter the challan date.");
    if (date > todayInput()) return setError("Challan date can't be in the future.");
    if (!wholeNumber(amount) || Number(amount) === 0) return setError("Enter the challan amount in whole rupees.");
    if (await run("/challans", "POST", { challanNumber: number.trim(), challanDate: date, amount: Number(amount) }, "Challan added")) {
      setNumber("");
      setDate("");
      setAmount("");
    }
  };

  return (
    <Card className="p-6">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
        <TriangleAlert className="size-5 text-red-500" /> Challan Details
      </h2>
      <ItemList
        busy={busy}
        items={items.map((c) => ({ id: c._id, title: c.challanNumber, sub: `Challan date ${showDate(c.challanDate)}`, amount: c.amount }))}
        onRemove={(id, title) => confirm(`Remove challan ${title}?`) && run(`/challans/${id}`, "DELETE", undefined, "Challan removed")}
      />
      {!locked && (
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_10rem_8rem_auto] sm:items-end">
          <div>
            <Label htmlFor="challan-number">Challan number</Label>
            <Input id="challan-number" className="mt-1.5 uppercase" maxLength={40} value={number} onChange={(e) => setNumber(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="challan-date">Challan date</Label>
            <Input id="challan-date" className="mt-1.5" type="date" max={todayInput()} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="challan-amount">Amount (₹)</Label>
            <Input id="challan-amount" className="mt-1.5" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.trim())} />
          </div>
          <Button type="button" onClick={add} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add
          </Button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}

// ---------------------------------------------------------------- Security deposit refund

export function DepositRefundCard({ booking, summary, onSaved }: Props & { summary: BookingSummary }) {
  const deposit = booking.securityDeposit ?? 0;
  const refund = booking.depositRefund;
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<"CASH" | "ONLINE">("CASH");
  const [reference, setReference] = useState("");
  const [date, setDate] = useState(todayInput);
  const [note, setNote] = useState("");
  const [newDeposit, setNewDeposit] = useState("");
  const [included, setIncluded] = useState(booking.source === "ADMIN_OFFLINE");
  const { busy, error, setError, run } = useBookingAction(booking, onSaved);
  const completed = booking.status === "COMPLETED";
  if (booking.status === "CANCELLED" && !refund) return null;

  const open = () => {
    setAmount(String(refund?.amount ?? summary.suggestedRefund ?? 0));
    setMode(refund?.mode ?? "CASH");
    setReference(refund?.reference ?? "");
    setDate(refund ? istDateInput(refund.refundedAt) : todayInput());
    setNote(refund?.note ?? "");
    setError("");
    setEditing(true);
  };

  const saveDeposit = async () => {
    if (!wholeNumber(newDeposit)) return setError("Enter the deposit amount in whole rupees.");
    if (await run("/security-deposit", "PUT", { amount: Number(newDeposit), alreadyInTotal: included }, "Security deposit saved")) setNewDeposit("");
  };

  const saveRefund = async () => {
    if (!wholeNumber(amount)) return setError("Enter the refund amount in whole rupees (0 if nothing is returned).");
    const value = Number(amount);
    if (value > (summary.maxRefund ?? deposit) && !refund) return setError(`The refund can't be more than ${formatINR(summary.maxRefund ?? deposit)}.`);
    if (mode === "ONLINE" && value > 0 && !/^[A-Za-z0-9-]{4,60}$/.test(reference.trim())) return setError("Enter the UTR / transaction ID of the refund.");
    if (!confirm(`Record a deposit refund of ${formatINR(value)}?\n${formatINR(deposit - value)} of the deposit will be retained against dues.`)) return;
    const ok = await run("/deposit-refund", "PUT", { amount: value, mode, reference: reference.trim() || undefined, refundedAt: date || undefined, note: note.trim() || undefined }, "Deposit refund saved");
    if (ok) setEditing(false);
  };

  return (
    <Card className="p-6">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
        <ShieldCheck className="size-5 text-brand-deep" /> Security Deposit Refund
      </h2>
      <dl className="mt-3 space-y-1 rounded-2xl bg-navy-50 p-4 text-sm">
        {(
          [
            ["Security deposit", formatINR(deposit)],
            ["Damage charges", formatINR(summary.damageTotal ?? 0)],
            ["Challan charges", formatINR(summary.challanTotal ?? 0)],
            refund
              ? ["Refunded to customer", formatINR(refund.amount)]
              : ["Suggested refund (after dues)", deposit ? formatINR(summary.suggestedRefund ?? 0) : "—"],
            ...(refund ? [["Retained against dues", formatINR(summary.depositRetained ?? 0)]] : []),
            ["Balance due from customer", formatINR(summary.balanceDue)],
            ...(summary.owedToCustomer ? [["Still owed to customer", formatINR(summary.owedToCustomer)]] : []),
          ] as [string, string][]
        ).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="text-navy-500">{k}</dt>
            <dd className="font-semibold text-navy-900">{v}</dd>
          </div>
        ))}
      </dl>
      {refund && (
        <p className="mt-2 text-xs text-navy-500">
          {refund.mode === "CASH" ? "Cash" : "Online"} · {showDate(refund.refundedAt)}
          {refund.reference && ` · Ref ${refund.reference}`}
          {refund.note && ` · ${refund.note}`}
        </p>
      )}

      {!refund && booking.status !== "CANCELLED" && (
        <details className="mt-3 rounded-2xl border border-navy-100 p-3" open={deposit === 0}>
          <summary className="cursor-pointer text-sm font-semibold text-navy-700">{deposit ? "Correct the deposit amount" : "No deposit recorded — add it"}</summary>
          <div className="mt-2 flex gap-2">
            <Input inputMode="numeric" aria-label="Security deposit amount" placeholder="Deposit ₹" value={newDeposit} onChange={(e) => setNewDeposit(e.target.value.trim())} />
            <Button type="button" variant="outline" onClick={saveDeposit} disabled={busy}>
              Save
            </Button>
          </div>
          <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-navy-600">
            <Checkbox checked={included} onCheckedChange={(v) => setIncluded(Boolean(v))} />
            Already part of the booking total (don&apos;t add it on top)
          </label>
        </details>
      )}

      {!!refund && !!summary.owedToCustomer && (
        <p className="mt-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          More was retained than the customer owes. Edit the refund to {formatINR(summary.suggestedRefund ?? 0)} once you&apos;ve paid it back.
        </p>
      )}

      {editing ? (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="refund-amount">Refund amount (₹)</Label>
              <Input id="refund-amount" className="mt-1.5" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.trim())} />
            </div>
            <div>
              <Label htmlFor="refund-mode">Paid by</Label>
              <select id="refund-mode" className={selectClass} value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
                <option value="CASH">Cash</option>
                <option value="ONLINE">Online (UPI / bank)</option>
              </select>
            </div>
            <div>
              <Label htmlFor="refund-date">Refund date</Label>
              <Input id="refund-date" className="mt-1.5" type="date" max={todayInput()} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            {mode === "ONLINE" && (
              <div>
                <Label htmlFor="refund-ref">UTR / transaction ID</Label>
                <Input id="refund-ref" className="mt-1.5" value={reference} onChange={(e) => setReference(e.target.value)} />
              </div>
            )}
          </div>
          <Textarea rows={2} aria-label="Refund note" placeholder="Internal note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={saveRefund} disabled={busy}>
              {busy && <Loader2 className="size-4 animate-spin" />} Save refund
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        deposit > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" onClick={open} disabled={!completed && !refund}>
              {refund ? "Edit refund" : "Record refund"}
            </Button>
            {refund && (
              <Button type="button" variant="outline" disabled={busy} onClick={() => confirm("Remove this refund record?") && run("/deposit-refund", "DELETE", undefined, "Refund record removed")}>
                Remove
              </Button>
            )}
            {!completed && !refund && <p className="w-full text-xs text-navy-500">Close the booking first — then record the refund.</p>}
          </div>
        )
      )}
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}
