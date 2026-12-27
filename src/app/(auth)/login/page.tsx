import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthShell } from "../_components/auth-shell";
import { LoginForm } from "../_components/login-form";

export const metadata: Metadata = {
  title: "Sign in · GrandFeast",
  description:
    "Sign in to GrandFeast to manage your catering bookings and event menus.",
};

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to manage your catering bookings and events."
    >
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
    </AuthShell>
  );
}
