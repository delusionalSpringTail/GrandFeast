import Link from "next/link";

import { cn } from "@/lib/utils";
import { BRAND } from "./nav-config";

/**
 * Geometric cloche mark: two concentric serving domes over a platter line,
 * with a sand-colored knob. Drawn in currentColor so it follows the theme.
 */
function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="5.4" r="1.5" className="fill-accent stroke-none" />
      <path d="M4.5 16.5a7.5 7.5 0 0 1 15 0" />
      <path d="M8.2 16.5a3.8 3.8 0 0 1 7.6 0" opacity="0.55" />
      <path d="M3 20h18" />
    </svg>
  );
}

export function BrandLogo({
  className,
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  const [lead, accent] = BRAND.nameParts;

  return (
    <Link
      href={BRAND.href}
      onClick={onNavigate}
      aria-label={`${BRAND.name} — home`}
      className={cn(
        "group flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-2xl outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[0.8rem] bg-primary text-primary-foreground shadow-sm transition-transform duration-300 group-hover:-rotate-3 motion-reduce:transition-none motion-reduce:group-hover:rotate-0">
        <BrandMark className="size-6" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[1.05rem] font-semibold tracking-tight text-foreground">
          {lead}
          {accent ? <span className="text-primary">{accent}</span> : null}
        </span>
        <span className="mt-1 hidden text-xs text-muted-foreground min-[420px]:block">
          {BRAND.tagline}
        </span>
      </span>
    </Link>
  );
}
