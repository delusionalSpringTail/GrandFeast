"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, Send } from "lucide-react";
import { toast } from "sonner";

import { BrandLogo } from "@/components/navbar/brand-logo";
import { NAV_LINKS } from "@/components/navbar/nav-config";

/** Current X (formerly Twitter) logo mark. */
function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

// Lucide dropped brand icons, so socials are small inline SVGs like XLogo.
function strokeIcon(paths: React.ReactNode) {
  return function SocialIcon({ className }: { className?: string }) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        {paths}
      </svg>
    );
  };
}

const FacebookLogo = strokeIcon(
  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />,
);
const InstagramLogo = strokeIcon(
  <>
    <rect x="2" y="2" width="20" height="20" rx="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </>,
);
const YoutubeLogo = strokeIcon(
  <>
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <path d="m10 15 5-3-5-3z" />
  </>,
);
const LinkedinLogo = strokeIcon(
  <>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4V8h4v2.5" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </>,
);

// Placeholder profile URLs — swap in the real handles when they exist.
const SOCIALS = [
  { label: "GrandFeast on Facebook", href: "https://facebook.com", Icon: FacebookLogo },
  { label: "GrandFeast on Instagram", href: "https://instagram.com", Icon: InstagramLogo },
  { label: "GrandFeast on X", href: "https://x.com", Icon: XLogo },
  { label: "GrandFeast on YouTube", href: "https://youtube.com", Icon: YoutubeLogo },
  { label: "GrandFeast on LinkedIn", href: "https://linkedin.com", Icon: LinkedinLogo },
];

export function Footer() {
  const [email, setEmail] = useState("");

  const subscribe = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setEmail("");
    toast.success("You're on the list — seasonal menus, first.");
  };

  return (
    <footer className="mt-auto border-t border-border/70 bg-card/60">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <BrandLogo />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Catering for weddings, corporate events, and gatherings across
            Bangladesh — fixed prices, composed menus, hospitality that travels.
          </p>
          <div className="flex flex-wrap gap-2">
            {SOCIALS.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="flex size-10 items-center justify-center rounded-full border border-border bg-background text-foreground transition hover:bg-accent hover:text-accent-foreground"
              >
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>

        <nav aria-label="Footer">
          <h3 className="text-sm font-semibold tracking-wide">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition hover:text-foreground">
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/register" className="transition hover:text-foreground">
                Become a catering partner
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h3 className="text-sm font-semibold tracking-wide">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              Dhaka, Bangladesh
            </li>
            <li className="flex gap-2.5">
              <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
              +880 1XXX-XXXXXX
            </li>
            <li className="flex gap-2.5">
              <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
              hello@grandfeast.example
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold tracking-wide">Seasonal menus</h3>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            New packages and festival menus, once in a while. No spam.
          </p>
          <form
            className="mt-4 flex overflow-hidden rounded-full border border-border bg-background focus-within:ring-2 focus-within:ring-ring"
            onSubmit={(e) => {
              e.preventDefault();
              subscribe();
            }}
          >
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              aria-label="Subscribe"
              className="flex items-center gap-1.5 bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              <Send className="size-4" />
              <span className="hidden sm:inline">Join</span>
            </button>
          </form>
        </div>
      </div>
      <div className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} GrandFeast. All rights reserved.</p>
          <p>Fixed prices · Pay in full after your event</p>
        </div>
      </div>
    </footer>
  );
}
