"use client";

import { Check, X } from "lucide-react";

import { cn } from "@/lib/utils";

/** Matches the Better Auth server default (no minPasswordLength override). */
export const MIN_PASSWORD_LENGTH = 8;

export type PasswordRule = {
  label: string;
  test: (password: string) => boolean;
};

export const PASSWORD_RULES: PasswordRule[] = [
  {
    label: `At least ${MIN_PASSWORD_LENGTH} characters`,
    test: (password) => password.length >= MIN_PASSWORD_LENGTH,
  },
  { label: "One uppercase letter", test: (password) => /[A-Z]/.test(password) },
  { label: "One lowercase letter", test: (password) => /[a-z]/.test(password) },
  { label: "One number", test: (password) => /\d/.test(password) },
];

export function isValidPassword(password: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(password));
}

/**
 * Floating password checklist: above the field on small screens, beside the
 * card only at xl (card is centered max-w-[460px]; at 1024px a 288px side
 * panel would overflow, at 1280px it fits with room to spare).
 */
export function PasswordChecklist({
  password,
  rules = PASSWORD_RULES,
  className,
}: {
  password: string;
  rules?: PasswordRule[];
  className?: string;
}) {
  return (
    <div
      aria-live="polite"
      className={cn(
        "absolute bottom-[calc(100%+10px)] left-0 z-30 w-full rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-xl",
        "animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none",
        "xl:top-6 xl:bottom-auto xl:left-[calc(100%+14px)] xl:w-72",
        className,
      )}
    >
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Password requirements
      </p>
      <ul className="mt-3 space-y-2">
        {rules.map((rule) => {
          const pass = rule.test(password);
          return (
            <li key={rule.label} className="flex items-center gap-2.5 text-sm">
              <span
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-full transition-colors motion-reduce:transition-none",
                  pass
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {pass ? (
                  <Check aria-hidden="true" className="size-3" />
                ) : (
                  <X aria-hidden="true" className="size-3" />
                )}
              </span>
              <span
                className={cn(
                  pass ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                {rule.label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
