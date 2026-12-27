"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, LoaderCircle, Mail } from "lucide-react";

import { toast } from "sonner";

import { signIn } from "@/lib/auth-client";
import {
  Divider,
  FieldError,
  FormAlert,
  PasswordInput,
  inputClassName,
  submitClassName,
} from "./auth-ui";
import { authHref, safeCallbackUrl } from "./safe-callback-url";
import { SocialAuthButtons } from "./social-auth-buttons";

function initialNotice(params: URLSearchParams): { tone: "error" | "success"; message: string } | null {
  if (params.get("blocked") === "1") {
    return {
      tone: "error",
      message: "Your account has been blocked. Please contact support.",
    };
  }
  const error = params.get("error");
  if (error) {
    if (error.toLowerCase().includes("block")) {
      return {
        tone: "error",
        message: "Your account has been blocked. Please contact support.",
      };
    }
    if (error === "access_denied") {
      return {
        tone: "error",
        message: "Google sign-in was cancelled. You can try again or use email.",
      };
    }
    return {
      tone: "error",
      message: "Sign-in with Google did not complete. Please try again or use email.",
    };
  }
  if (params.get("registered") === "1") {
    return {
      tone: "success",
      message: "Account created — sign in to start planning your feast.",
    };
  }
  return null;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safeCallbackUrl(searchParams.get("callbackUrl"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice] = useState(() => initialNotice(searchParams));
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const errors: typeof fieldErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (!password) errors.password = "Enter your password.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setFormError(null);
    setLoading(true);
    const { error } = await signIn.email({
      email: email.trim(),
      password,
      callbackURL: callbackUrl,
    });
    if (error) {
      setLoading(false);
      const message =
        error.message ?? "Sign-in failed. Check your details and try again.";
      setFormError(message);
      toast.error(message);
      return;
    }
    toast.success("Welcome back to GrandFeast");
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {notice && !formError ? (
        <FormAlert tone={notice.tone} message={notice.message} />
      ) : null}
      {formError ? <FormAlert tone="error" message={formError} /> : null}

      <SocialAuthButtons callbackUrl={callbackUrl} />
      <Divider />

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="relative space-y-1.5">
          <label htmlFor="login-email" className="text-sm font-medium">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            className={`${inputClassName} pr-10`}
          />
          <Mail aria-hidden="true" className="pointer-events-none absolute top-12 right-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
          <FieldError id="login-email-error" message={fieldErrors.email} />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="login-password" className="text-sm font-medium">
              Password
            </label>
            <span className="text-xs text-muted-foreground">
              Forgot password? Contact support
            </span>
          </div>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
          />
          <FieldError id="login-password-error" message={fieldErrors.password} />
        </div>

        <button
          type="submit"
          disabled={loading}
          className={submitClassName}
        >
          {loading ? (
            <LoaderCircle aria-hidden="true" className="size-4.5 animate-spin motion-reduce:animate-none" />
          ) : null}
          {loading ? "Logging in…" : "Log in"}
          {!loading ? <ArrowRight aria-hidden="true" className="size-4.5" /> : null}
        </button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        New to GrandFeast?{" "}
        <Link
          href={authHref("/register", callbackUrl)}
          className="font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          Create an account
        </Link>
      </p>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        By continuing you agree to GrandFeast&apos;s terms of service and
        privacy policy for catering bookings.
      </p>
    </div>
  );
}
