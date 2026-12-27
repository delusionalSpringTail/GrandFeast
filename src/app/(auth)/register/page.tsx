import type { Metadata } from "next";
import { Suspense } from "react";

import { BrandLogo } from "@/components/navbar/brand-logo";
import { RegisterForm } from "../_components/register-form";

export const metadata: Metadata = {
  title: "Create account · GrandFeast",
  description:
    "Create a GrandFeast account to book catering for weddings, corporate events, and gatherings.",
};

export default function RegisterPage() {
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center sm:px-6 sm:py-14">
      <div className="w-full max-w-[460px] rounded-3xl border border-border bg-card/95 p-6 text-card-foreground shadow-[0_18px_50px_-24px_rgb(0_0_0/0.25)] backdrop-blur sm:p-9">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <h1 className="mt-6 text-center text-2xl font-bold tracking-tight">
          Create your account
        </h1>
        <p className="mt-1.5 text-center text-sm text-muted-foreground">
          Plan weddings, corporate events, and gatherings with GrandFeast.
        </p>
        <div className="mt-6">
          <Suspense
            fallback={
              <div
                aria-hidden="true"
                className="h-96 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"
              />
            }
          >
            <RegisterForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
