"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { signOut, useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { AuthArea } from "./auth-area";
import { BrandLogo } from "./brand-logo";
import { MobileNav } from "./mobile-nav";
import { NAV_LINKS, isActiveRoute } from "./nav-config";

/**
 * Floating, docked navbar. Translucent with a hairline border at rest;
 * past 24px of scroll it compacts and firms up its surface and shadow so
 * content passing underneath stays readable.
 *
 * Layout: logo left, pill nav rail truly centered on lg (1fr/auto/1fr
 * grid), auth area right from md up, sheet menu below lg.
 */
export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const sessionUser = session?.user ?? null;

  // Blocked while signed in: hide account actions (skeleton footprint),
  // sign out once, and land on /login?blocked=1. The ref guards against
  // repeat effects / redirect loops while the session clears.
  const isBlocked = sessionUser?.isBlocked === true;
  const user = isBlocked ? null : sessionUser;
  const authPending = isPending || isBlocked;
  const blockedHandledFor = useRef<string | null>(null);
  const blockedUserId = isBlocked ? sessionUser.id : null;

  useEffect(() => {
    if (!blockedUserId) return;
    if (blockedHandledFor.current === blockedUserId) return;
    blockedHandledFor.current = blockedUserId;

    void (async () => {
      await signOut().catch(() => {});
      router.refresh();
      if (pathname !== "/login") {
        router.replace("/login?blocked=1");
      }
    })();
  }, [blockedUserId, pathname, router]);

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  // Measured sliding indicator for the desktop rail. Measured in an
  // effect (never during render) so SSR markup stays stable; hidden
  // until first measurement and when no route is active.
  const railRef = useRef<HTMLUListElement>(null);
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
  } | null>(null);
  // No slide animation until the first real measurement lands, so the
  // pill never glides in from a wrong initial position on first paint.
  const [indicatorReady, setIndicatorReady] = useState(false);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    const measure = () => {
      const activeIndex = NAV_LINKS.findIndex((link) =>
        isActiveRoute(pathname, link.href),
      );
      const activeLink =
        activeIndex >= 0 ? linkRefs.current[activeIndex] : null;
      if (!activeLink || activeLink.offsetWidth === 0) {
        setIndicator(null);
        return;
      }
      // Measure against the rail itself. offsetLeft is relative to the
      // nearest positioned ancestor (the <li>), not the rail, which
      // pinned the pill to the rail's left edge at the active width.
      const railRect = rail.getBoundingClientRect();
      const linkRect = activeLink.getBoundingClientRect();
      setIndicator({
        left: linkRect.left - railRect.left,
        width: linkRect.width,
      });
      requestAnimationFrame(() => setIndicatorReady(true));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [pathname]);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="mx-auto w-full max-w-7xl px-3 pt-3 sm:px-5 sm:pt-4 lg:px-8">
        <div
          className={cn(
            "flex items-center gap-3 rounded-2xl border px-3 backdrop-blur-xl transition-[height,background-color,border-color,box-shadow] duration-300 motion-reduce:transition-none sm:px-4 lg:grid lg:grid-cols-[1fr_auto_1fr]",
            scrolled
              ? "h-14 border-border bg-background/90 shadow-lg shadow-foreground/5"
              : "h-16 border-border/70 bg-background/70 shadow-sm",
          )}
        >
          <BrandLogo className="justify-self-start" />

          <nav aria-label="Primary" className="hidden justify-self-center lg:block">
            <ul
              ref={railRef}
              className="relative flex items-center gap-1 rounded-full border border-border/70 bg-muted/60 p-1"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-1 bottom-1 rounded-full bg-primary shadow-sm ease-out motion-reduce:transition-none",
                  indicatorReady
                    ? "transition-[left,width,opacity] duration-300"
                    : "transition-none",
                  indicator ? "opacity-100" : "opacity-0",
                )}
                style={
                  indicator
                    ? { left: indicator.left, width: indicator.width }
                    : { left: 0, width: 0 }
                }
              />
              {NAV_LINKS.map((link, index) => {
                const active = isActiveRoute(pathname, link.href);
                return (
                  <li key={link.href} className="relative z-10">
                    <Link
                      ref={(el) => {
                        linkRefs.current[index] = el;
                      }}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "block rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap outline-none transition-colors duration-200 motion-reduce:transition-none xl:px-5",
                        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                        active
                          ? "text-primary-foreground hover:text-primary-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-2 justify-self-end lg:ml-0">
            <div className="hidden md:block">
              <AuthArea user={user} isPending={authPending} pathname={pathname} />
            </div>
            <div className="lg:hidden">
              <MobileNav user={user} isPending={authPending} pathname={pathname} />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
