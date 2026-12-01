import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { BadgeIndianRupee, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/brand/logo";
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
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-navy-950 bg-lanes lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -right-32 top-10 -z-0 size-[420px] rounded-full bg-lime/15 blur-[140px]" />
        <Logo onDark />
        <div className="relative z-10">
          <p className="max-w-md text-balance font-display text-4xl font-extrabold leading-[1.05] text-white">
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
        <div className="relative z-10 aspect-[16/9] overflow-hidden rounded-2xl bg-navy-900">
          <Image
            src={bookingFlow && car!.image ? car!.image : "/images/hero-suv.jpg"}
            alt={bookingFlow ? car!.imageAlt || car!.name : "Ride to Road self-drive SUV"}
            fill
            sizes="50vw"
            className="object-cover"
          />
        </div>
      </div>

      <div className="flex flex-col items-center bg-navy-50 px-4 py-8 sm:py-12 lg:justify-center lg:bg-white">
        <div className="mb-6 lg:hidden">
          <Logo />
        </div>

        {bookingFlow && (
          <div className="mb-5 flex w-full max-w-sm flex-col items-center gap-5">
            <LoginBookingSteps className="w-full" />
            <BookingLoginSummary car={car!} context={booking!} />
          </div>
        )}

        <Suspense fallback={<div className="h-96 w-full max-w-sm animate-pulse rounded-3xl bg-navy-100" />}>
          <LoginForm
            redirectTo={redirectTo}
            title={bookingFlow ? "Log in to continue booking" : "Login / Sign up"}
            subtitle={
              bookingFlow
                ? `Enter your mobile number — we'll send an OTP and take you straight to your ${car!.name} booking.`
                : "Enter your mobile number to continue with an OTP."
            }
          />
        </Suspense>
      </div>
    </main>
  );
}
