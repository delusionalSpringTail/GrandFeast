"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";

import { toast } from "sonner";

import { signIn } from "@/lib/auth-client";
import { FormAlert } from "./auth-ui";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4.5 shrink-0">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5L1.3 17.2C3.3 21.2 7.3 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4L1.3 6.8C.5 8.4 0 10.1 0 12s.5 3.6 1.3 5.2l3.9-2.8z"
      />
      <path
        fill="#EA4335"
        d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.8 1.3 6.8l3.9 2.8c.9-2.8 3.6-4.9 6.8-4.9z"
      />
    </svg>
  );
}

export function SocialAuthButtons({ callbackUrl }: { callbackUrl: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogle() {
    setError(null);
    setLoading(true);
    const { error } = await signIn.social({
      provider: "google",
      callbackURL: callbackUrl,
    });
    // On success the browser redirects to Google; only errors land here.
    if (error) {
      setLoading(false);
      const message =
        error.message ??
        "Google sign-in could not start. Please try again or use email.";
      setError(message);
      toast.error(message);
    }
  }

  return (
    <div className="space-y-3">
      {error ? <FormAlert tone="error" message={error} /> : null}
      <button
        type="button"
        onClick={handleGoogle}
        disabled={loading}
        className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-input bg-background text-sm font-medium text-foreground shadow-xs outline-none transition hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
      >
        {loading ? (
          <LoaderCircle aria-hidden="true" className="size-4.5 animate-spin motion-reduce:animate-none" />
        ) : (
          <GoogleMark />
        )}
        Continue with Google
      </button>
    </div>
  );
}
