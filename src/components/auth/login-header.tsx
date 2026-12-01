"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { WhatsappIcon } from "@/components/brand/social-icons";
import { whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

export function LoginHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-white transition-[box-shadow,border-color] duration-300",
        scrolled ? "border-navy-100 shadow-[0_8px_24px_-16px_rgba(14,29,38,0.35)]" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-screen-2xl items-center justify-between gap-3 px-4 sm:h-[72px] sm:px-6 lg:px-10">
        <Logo className="h-9 sm:h-10" />
        <a
          href={whatsappLink("Hi Ride to Road, I need help logging in.")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-navy-200 bg-white px-3.5 text-sm font-semibold text-navy-800 transition-colors hover:border-navy-900 hover:text-navy-900 sm:px-4"
        >
          <WhatsappIcon className="size-4 text-[#25D366]" />
          <span>
            Need help<span className="hidden sm:inline">? Chat with us</span>
          </span>
        </a>
      </div>
    </header>
  );
}
