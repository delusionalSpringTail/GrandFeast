import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import type { BookingStatus } from "@/lib/dashboard/types";

export const EVENT_STEPS = [
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
] as const;

export type EventStep = (typeof EVENT_STEPS)[number];

/** Forward-only progression; -1 for Pending/Cancelled/Rejected. */
export function eventStepIndex(status: BookingStatus): number {
  return (EVENT_STEPS as readonly string[]).indexOf(status);
}

export function EventStepper({
  status,
  className,
}: {
  status: BookingStatus;
  className?: string;
}) {
  const current = eventStepIndex(status);
  if (current < 0) return null;

  return (
    <ol
      aria-label={`Event progress: ${status}`}
      className={cn("flex items-center gap-1.5", className)}
    >
      {EVENT_STEPS.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step} className="flex min-w-0 flex-1 items-center gap-1.5">
            <span
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold tabular-nums",
                done &&
                  "border-primary bg-primary text-primary-foreground",
                active &&
                  "border-primary bg-accent text-accent-foreground ring-2 ring-primary/25",
                !done &&
                  !active &&
                  "border-border bg-muted text-muted-foreground",
              )}
            >
              {done ? (
                <Check aria-hidden="true" className="size-3.5" />
              ) : (
                index + 1
              )}
            </span>
            <span
              className={cn(
                "hidden truncate text-xs whitespace-nowrap sm:block",
                active
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground",
              )}
            >
              {step}
            </span>
            {index < EVENT_STEPS.length - 1 ? (
              <span
                aria-hidden="true"
                className={cn(
                  "h-px min-w-3 flex-1",
                  done ? "bg-primary" : "bg-border",
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
