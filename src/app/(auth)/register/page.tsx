import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthShell } from "../_components/auth-shell";
import { RegisterForm } from "../_components/register-form";

export const metadata: Metadata = {
  title: "Create account · GrandFeast",
  description:
    "Create a GrandFeast account to book catering for weddings, corporate events, and gatherings.",
};

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Plan weddings, corporate events, and gatherings with GrandFeast."
    >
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
    </AuthShell>
  );
}
