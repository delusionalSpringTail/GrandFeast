"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { Navbar } from "@/components/navbar/navbar";
import { Footer } from "@/components/footer/footer";
import { AssistantWidget } from "@/components/ai/assistant-widget";

/** Exact routes that render as standalone pages, without the site navbar. */
const STANDALONE_ROUTES = new Set(["/login", "/register"]);

/**
 * Site chrome for the root layout: floating navbar + top offset everywhere,
 * except the standalone auth pages and the dashboard workspaces (which have
 * their own sidebar/topbar shell) — those own the full viewport.
 * usePathname resolves during SSR, so there is no flash or mismatch.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (STANDALONE_ROUTES.has(pathname)) {
    return <>{children}</>;
  }

  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return (
      <>
        {children}
        <AssistantWidget />
      </>
    );
  }

  return (
    <>
      <Navbar />
      {/* Offset for the fixed floating navbar (bar + top gap + breathing room). */}
      <div className="flex flex-1 flex-col pt-[5.75rem] sm:pt-24">
        {children}
        <Footer />
      </div>
      <AssistantWidget />
    </>
  );
}
