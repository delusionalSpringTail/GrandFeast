import type { Metadata } from "next";
import { Suspense } from "react";

import { BrandLogo } from "@/components/navbar/brand-logo";
import { LoginForm } from "../_components/login-form";

export const metadata: Metadata = {
  title: "Sign in · GrandFeast",
  description:
    "Sign in to GrandFeast to manage your catering bookings and event menus.",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center sm:px-6 sm:py-14">
      <div className="w-full max-w-[460px] rounded-3xl border border-border bg-card/95 p-6 text-card-foreground shadow-[0_18px_50px_-24px_rgb(0_0_0/0.25)] backdrop-blur sm:p-9">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <h1 className="mt-6 text-center text-2xl font-bold tracking-tight">
          Welcome back
        </h1>
        <p className="mt-1.5 text-center text-sm text-muted-foreground">
          Log in to manage your catering bookings and events.
        </p>
        <div className="mt-6">
          <Suspense
            fallback={
              <div
                aria-hidden="true"
                className="h-72 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"
              />
            }
          >
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
