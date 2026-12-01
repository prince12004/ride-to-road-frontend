import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { BadgeIndianRupee, ShieldCheck, Sparkles } from "lucide-react";
import { LoginHeader } from "@/components/auth/login-header";
import { LoginForm } from "@/components/auth/login-form";
import { BookingLoginSummary, LoginBookingSteps } from "@/components/auth/booking-login-summary";
import { getCarBySlug } from "@/lib/content";
import { parseBookingRedirect, safeRedirect } from "@/lib/login-redirect";
import type { CarDetail } from "@/types";

export const metadata: Metadata = {
  title: "Login",
  robots: { index: false, follow: false },
};

const highlights = [
  { icon: ShieldCheck, label: "Secure OTP login — no passwords to remember" },
  { icon: BadgeIndianRupee, label: "Transparent pricing, every time" },
  { icon: Sparkles, label: "Manage bookings from one dashboard" },
];

interface LoginPageProps {
  searchParams: Promise<{ redirect?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { redirect } = await searchParams;
  const redirectTo = safeRedirect(redirect);

  // Came from "Book Now"? Show the car so the visitor knows why they're here
  // and that their booking continues right after login.
  const booking = parseBookingRedirect(redirect);
  let car: CarDetail | null = null;
  if (booking) {
    try {
      car = await getCarBySlug(booking.slug);
    } catch {
      car = null; // the login form still works without the summary
    }
  }
  const bookingFlow = Boolean(booking && car);

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <LoginHeader />

      <main className="grid flex-1 lg:grid-cols-2">
        {/* Brand panel (desktop): stays in view while the form column scrolls. */}
        <aside className="relative hidden overflow-hidden bg-navy-950 bg-lanes lg:sticky lg:top-[72px] lg:flex lg:h-[calc(100dvh-72px)] lg:flex-col lg:justify-between lg:gap-8 lg:p-12 xl:p-14">
          <div className="pointer-events-none absolute -right-32 top-10 -z-0 size-[420px] rounded-full bg-lime/15 blur-[140px]" />
          <div className="relative z-10">
            <p className="max-w-md text-balance font-display text-4xl font-extrabold leading-[1.05] text-white xl:text-[42px]">
              {bookingFlow ? (
                <>
                  One quick step, then your <span className="text-lime">{car!.name}</span> is yours to book.
                </>
              ) : (
                "Your next self-drive trip is one OTP away."
              )}
            </p>
            <ul className="mt-8 space-y-4">
              {highlights.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3 text-sm text-navy-200">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lime/15 text-lime">
                    <Icon className="size-4" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative z-10 aspect-[16/9] max-h-[42vh] overflow-hidden rounded-2xl bg-navy-900">
            <Image
              src={bookingFlow && car!.image ? car!.image : "/images/hero-suv.jpg"}
              alt={bookingFlow ? car!.imageAlt || car!.name : "Ride to Road self-drive SUV"}
              fill
              sizes="50vw"
              className="object-cover"
            />
          </div>
        </aside>

        {/* Form column: white on phones, soft grey with a card on tablets, white beside the panel on desktop. */}
        <section className="flex flex-col items-center bg-white px-5 pb-12 pt-4 sm:bg-navy-50 sm:px-8 sm:pb-16 sm:pt-10 lg:justify-center lg:bg-white lg:py-12">
          <div className="flex w-full max-w-md flex-col gap-5 sm:gap-7">
            {bookingFlow && (
              <>
                <LoginBookingSteps />
                <BookingLoginSummary car={car!} context={booking!} />
              </>
            )}

            <Suspense fallback={<div className="h-96 w-full animate-pulse rounded-3xl bg-navy-100" />}>
              <LoginForm
                redirectTo={redirectTo}
                eyebrow={bookingFlow ? "Step 1 of 3" : "Welcome to Ride to Road"}
                title={bookingFlow ? "Log in to continue booking" : "Login or sign up"}
                subtitle={
                  bookingFlow
                    ? `Enter your mobile number. We'll send an OTP and take you straight to your ${car!.name} booking.`
                    : "Enter your mobile number and we'll send you a one-time password."
                }
              />
            </Suspense>

            {/* Phones/tablets: the brand panel is hidden, so keep its reassurance here. */}
            <ul className="grid gap-3 border-t border-navy-100 pt-6 sm:border-0 sm:pt-0 lg:hidden">
              {highlights.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3 text-sm text-navy-600">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lime/15 text-brand-deep">
                    <Icon className="size-4" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
