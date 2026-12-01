import Image from "next/image";
import Link from "next/link";
import { format, isValid, parseISO } from "date-fns";
import { ArrowLeft, CalendarDays, Check, MapPin } from "lucide-react";
import { cn, formatINR } from "@/lib/utils";
import type { BookingLoginContext } from "@/lib/login-redirect";
import type { CarDetail } from "@/types";

const STEPS = ["Login", "Booking details", "Confirm"] as const;

/** "Book Now → Login → Booking details → Confirm", with Login as the current step. */
export function LoginBookingSteps({ className }: { className?: string }) {
  return (
    <ol className={cn("flex items-center gap-2", className)} aria-label="Booking steps">
      {STEPS.map((step, i) => (
        <li key={step} className="flex flex-1 items-center gap-2 last:flex-none">
          <span className="flex items-center gap-1.5">
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full font-display text-[11px] font-extrabold",
                i === 0 ? "bg-navy-900 text-white" : "bg-navy-100 text-navy-400",
              )}
              aria-current={i === 0 ? "step" : undefined}
            >
              {i + 1}
            </span>
            <span className={cn("whitespace-nowrap text-xs font-semibold", i === 0 ? "text-navy-900" : "text-navy-400")}>{step}</span>
          </span>
          {i < STEPS.length - 1 && <span className="h-px min-w-3 flex-1 bg-navy-200" />}
        </li>
      ))}
    </ol>
  );
}

function formatWhen(date?: string, time?: string) {
  if (!date) return null;
  const d = parseISO(time ? `${date}T${time}` : date);
  if (!isValid(d)) return null;
  return format(d, time ? "EEE, d MMM · h:mm a" : "EEE, d MMM");
}

/** The car the visitor is booking, shown above the login form. */
export function BookingLoginSummary({ car, context }: { car: CarDetail; context: BookingLoginContext }) {
  const pickup = formatWhen(context.pickupDate, context.pickupTime);
  const drop = formatWhen(context.returnDate, context.returnTime);
  const price = car.pricePerHour ? `${formatINR(car.pricePerHour)}/hr` : `${formatINR(car.pricePerDay)}/day`;

  return (
    <div className="w-full">
      <Link href={context.carHref} className="-ml-1 inline-flex min-h-10 items-center gap-1.5 rounded-full px-1 text-sm font-semibold text-navy-500 hover:text-navy-900">
        <ArrowLeft className="size-4" /> Back to {car.name}
      </Link>

      <div className="mt-2 rounded-3xl border border-navy-100 bg-white p-3.5 shadow-[0_18px_40px_-30px_rgba(14,29,38,0.45)] sm:p-4">
        <div className="flex items-center gap-3">
          <div className="relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-2xl bg-navy-50 sm:w-24">
            {car.image && <Image src={car.image} alt={car.imageAlt || car.name} fill sizes="96px" className="object-cover" />}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-deep">You&apos;re booking</p>
            <p className="truncate font-display text-lg font-bold text-navy-900">{car.name}</p>
            <p className="text-sm text-navy-500">
              {car.brand} · <span className="font-semibold text-navy-800">{price}</span>
            </p>
          </div>
        </div>

        {(context.city || pickup) && (
          <ul className="mt-3 space-y-1.5 border-t border-dashed border-navy-100 pt-3 text-xs text-navy-600">
            {context.city && (
              <li className="flex items-center gap-2">
                <MapPin className="size-3.5 shrink-0 text-navy-400" /> {context.city}
              </li>
            )}
            {pickup && (
              <li className="flex items-center gap-2">
                <CalendarDays className="size-3.5 shrink-0 text-navy-400" />
                <span>
                  {pickup}
                  {drop && <> → {drop}</>}
                </span>
              </li>
            )}
          </ul>
        )}

        <p className="mt-3 hidden items-center gap-1.5 rounded-2xl bg-lime/15 px-3 py-2 text-xs font-medium text-brand-deep sm:flex">
          <Check className="size-3.5 shrink-0" /> Your car{pickup ? " and dates are" : " is"} saved — you&apos;ll continue right after login.
        </p>
      </div>
    </div>
  );
}
