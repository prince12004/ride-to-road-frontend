"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { OtpInput } from "@/components/auth/otp-input";
import { apiFetch, ApiClientError } from "@/lib/api";
import { toast } from "@/store/toast-store";
import { useAuthStore } from "@/store/auth-store";
import { cn } from "@/lib/utils";

const mobileSchema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
});
type MobileValues = z.infer<typeof mobileSchema>;

const otpSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit OTP"),
  name: z.string().optional(),
});
type OtpValues = z.infer<typeof otpSchema>;

interface RequestOtpResponse {
  isNewUser: boolean;
  devOtp?: string;
}

interface VerifyOtpResponse {
  user: { id: string; name: string; mobile: string; email?: string };
  accessToken: string;
}

const RESEND_COOLDOWN_SECONDS = 30;

export function LoginForm({
  redirectTo,
  eyebrow,
  title = "Login / Sign up",
  subtitle = "Enter your mobile number to continue with an OTP.",
}: {
  /** Where to go after login — already validated as a same-site path (see safeRedirect). */
  redirectTo: string;
  /** Small label above the title, e.g. "Step 1 of 3". */
  eyebrow?: string;
  title?: string;
  subtitle?: string;
}) {
  const autoSubmitted = useRef(false);
  const setSession = useAuthStore((s) => s.setSession);

  const [step, setStep] = useState<"mobile" | "otp">("mobile");
  const [mobile, setMobile] = useState("");
  const [isNewUser, setIsNewUser] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Set once the OTP is accepted: the form stays locked while the next page loads.
  const [signedIn, setSignedIn] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const mobileForm = useForm<MobileValues>({
    resolver: zodResolver(mobileSchema),
    defaultValues: { mobile: "" },
  });

  const otpForm = useForm<OtpValues>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "", name: "" },
  });

  // Returning users: submit as soon as all 6 digits are in (typed or pasted).
  // New users still need to enter their name, so they press the button.
  const otpValue = otpForm.watch("otp");
  useEffect(() => {
    if (step !== "otp" || isNewUser || submitting) return;
    if (/^\d{6}$/.test(otpValue ?? "") && !autoSubmitted.current) {
      autoSubmitted.current = true;
      void otpForm.handleSubmit(onSubmitOtp)();
    }
    if ((otpValue ?? "").length < 6) autoSubmitted.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otpValue, step, isNewUser]);

  const requestOtp = async (mobileNumber: string) => {
    const res = await apiFetch<RequestOtpResponse>("/auth/request-otp", {
      method: "POST",
      body: JSON.stringify({ mobile: mobileNumber }),
    });
    setIsNewUser(res.data.isNewUser);
    setDevOtp(res.data.devOtp ?? null);
    setCooldown(RESEND_COOLDOWN_SECONDS);
    return res.data;
  };

  const onSubmitMobile = async (values: MobileValues) => {
    setSubmitting(true);
    try {
      await requestOtp(values.mobile);
      setMobile(values.mobile);
      otpForm.reset({ otp: "", name: "" });
      setStep("otp");
    } catch (err) {
      toast({
        title: "Could not send OTP",
        description: err instanceof ApiClientError ? err.message : "Something went wrong. Please try again.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const onResend = async () => {
    if (cooldown > 0 || submitting) return;
    setSubmitting(true);
    try {
      await requestOtp(mobile);
      toast({ title: "OTP resent", variant: "success" });
    } catch (err) {
      toast({
        title: "Could not resend OTP",
        description: err instanceof ApiClientError ? err.message : "Something went wrong. Please try again.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmitOtp = async (values: OtpValues) => {
    if (signedIn) return; // already verified; the code is single-use
    if (isNewUser && !values.name?.trim()) {
      otpForm.setError("name", { message: "Please enter your name" });
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<VerifyOtpResponse>("/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          mobile,
          otp: values.otp,
          ...(isNewUser ? { name: values.name } : {}),
        }),
      });
      setSession(res.data.user, res.data.accessToken);
      setSignedIn(true);
      toast({
        title: `Welcome${res.data.user.name ? `, ${res.data.user.name}` : ""}!`,
        variant: "success",
      });
      // Full page load, not router.replace: in production the client router
      // may have cached the logged-out "/book/… → /login" redirect from when
      // Book Now was clicked, and a soft navigation would replay it and leave
      // the user stuck here. A real request carries the new session cookie.
      window.location.replace(redirectTo);
      return; // keep the button locked + spinning until the booking page loads
    } catch (err) {
      autoSubmitted.current = false; // editing a digit retries automatically
      toast({
        title: "Verification failed",
        description: err instanceof ApiClientError ? err.message : "Something went wrong. Please try again.",
        variant: "error",
      });
    }
    setSubmitting(false);
  };

  return (
    <div className="flex w-full flex-col items-center">
      {/* Phones: flat and full-width. Tablet/desktop: a card. */}
      <Card className="w-full border-0 bg-transparent p-0 sm:border sm:bg-white sm:p-8 sm:shadow-[0_30px_80px_-24px_rgba(8,19,26,0.18)] lg:p-9">
        {step === "mobile" ? (
          <>
            {eyebrow && <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-deep">{eyebrow}</p>}
            <h1 className={cn("text-balance font-display text-[26px] font-extrabold leading-tight tracking-tight text-navy-950 sm:text-[28px]", eyebrow && "mt-2")}>
              {title}
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-navy-500">{subtitle}</p>
            <form onSubmit={mobileForm.handleSubmit(onSubmitMobile)} className="mt-7 space-y-5" noValidate>
              <div>
                <Label htmlFor="login-mobile">Mobile number</Label>
                <div
                  className={cn(
                    "mt-2 flex h-14 items-stretch overflow-hidden rounded-2xl border bg-white transition-shadow focus-within:border-navy-900 focus-within:ring-2 focus-within:ring-lime",
                    mobileForm.formState.errors.mobile ? "border-red-400" : "border-navy-200",
                  )}
                >
                  <span className="flex items-center border-r border-navy-100 bg-navy-50 px-4 text-base font-semibold text-navy-700">+91</span>
                  {/* 16px text: smaller fonts make iOS Safari zoom the page on focus. */}
                  <input
                    id="login-mobile"
                    className="w-full min-w-0 border-0 bg-transparent px-4 text-base font-semibold tracking-wide text-navy-900 outline-none placeholder:font-medium placeholder:tracking-normal placeholder:text-navy-300"
                    placeholder="98765 43210"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    autoFocus
                    aria-invalid={Boolean(mobileForm.formState.errors.mobile)}
                    {...mobileForm.register("mobile")}
                  />
                </div>
                {mobileForm.formState.errors.mobile && (
                  <p className="mt-1.5 text-sm text-red-600">{mobileForm.formState.errors.mobile.message}</p>
                )}
              </div>
              <Button type="submit" size="lg" className="h-14 w-full text-base" disabled={submitting}>
                {submitting ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                Send OTP
              </Button>
              <p className="text-balance text-center text-sm text-navy-500">New here? This same step creates your account.</p>
            </form>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setStep("mobile")}
              className="-ml-1 mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-full px-1 text-sm font-semibold text-navy-500 hover:text-navy-900"
            >
              <ArrowLeft className="size-4" /> Change number
            </button>
            <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-navy-950 sm:text-[28px]">Enter the OTP</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-navy-500">
              We sent a 6-digit code to <span className="whitespace-nowrap font-semibold text-navy-900">+91 {mobile}</span>
            </p>

            {devOtp && (
              <div className="mt-4 rounded-2xl border border-dashed border-lime-500 bg-lime/10 p-3 text-xs text-brand-deep">
                <p className="font-semibold">
                  Development mode — since no SMS provider is configured yet, here&apos;s your OTP:
                </p>
                <p className="mt-1 font-display text-lg font-extrabold tracking-widest text-navy-900">{devOtp}</p>
              </div>
            )}

            <form onSubmit={otpForm.handleSubmit(onSubmitOtp)} className="mt-7 space-y-5" noValidate>
              <div>
                <Label>One-time password</Label>
                <div className="mt-2">
                  <OtpInput
                    value={otpForm.watch("otp") || ""}
                    onChange={(v) => otpForm.setValue("otp", v, { shouldValidate: true })}
                    autoFocus
                    hasError={Boolean(otpForm.formState.errors.otp)}
                  />
                </div>
                {otpForm.formState.errors.otp && (
                  <p className="mt-1.5 text-sm text-red-600">{otpForm.formState.errors.otp.message}</p>
                )}
              </div>
              {isNewUser && (
                <div>
                  <Label htmlFor="login-name">Your name</Label>
                  <p className="mt-0.5 text-xs text-navy-400">First time here — tell us what to call you.</p>
                  <Input
                    id="login-name"
                    className="mt-2 h-14 text-base"
                    placeholder="Full name"
                    autoComplete="name"
                    {...otpForm.register("name")}
                  />
                  {otpForm.formState.errors.name && (
                    <p className="mt-1.5 text-sm text-red-600">{otpForm.formState.errors.name.message}</p>
                  )}
                </div>
              )}
              <Button type="submit" size="lg" className="h-14 w-full text-base" disabled={submitting || signedIn}>
                {submitting || signedIn ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                {signedIn ? "Signed in — taking you there…" : submitting ? "Verifying…" : "Verify & Continue"}
              </Button>
            </form>

            <button
              type="button"
              onClick={onResend}
              disabled={cooldown > 0 || submitting}
              className="mt-3 min-h-11 w-full text-center text-sm font-semibold text-navy-500 hover:text-navy-900 disabled:opacity-60"
            >
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
            </button>
          </>
        )}
      </Card>
      <p className="mt-5 text-balance text-center text-xs leading-relaxed text-navy-400">
        By continuing you agree to our{" "}
        <Link href="/terms-and-conditions" className="font-semibold text-navy-600 underline underline-offset-2 hover:text-navy-900">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy-policy" className="font-semibold text-navy-600 underline underline-offset-2 hover:text-navy-900">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
