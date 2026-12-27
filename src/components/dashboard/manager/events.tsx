"use client";

import { useMemo, useState } from "react";
import { ArrowRight, CalendarClock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  EVENT_STEPS,
  EventStepper,
  eventStepIndex,
} from "@/components/dashboard/event-stepper";
import { StatusBadge } from "@/components/dashboard/status-badge";
import type { Booking } from "@/lib/dashboard/types";
import { PageHeader } from "../admin/shared";
import { BookingMeta, CustomerCell, useManagerScope } from "./shared";

const TABS = [
  { value: "upcoming", label: "Upcoming" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
] as const;

export function ManagerEvents() {
  const { data, actions, bookings } = useManagerScope();
  const [tab, setTab] = useState<string>("upcoming");
  const [completeTarget, setCompleteTarget] = useState<Booking | null>(null);

  const grouped = useMemo(() => {
    const byDate = [...bookings].sort((a, b) =>
      `${a.eventDate}T${a.eventTime}`.localeCompare(
        `${b.eventDate}T${b.eventTime}`,
      ),
    );
    return {
      upcoming: byDate.filter(
        (b) => b.status === "Confirmed" || b.status === "Preparation",
      ),
      ongoing: byDate.filter((b) => b.status === "In Progress"),
      completed: byDate
        .filter((b) => b.status === "Completed")
        .reverse(),
    };
  }, [bookings]);

  const visible =
    tab === "ongoing"
      ? grouped.ongoing
      : tab === "completed"
        ? grouped.completed
        : grouped.upcoming;

  function advance(booking: Booking) {
    const index = eventStepIndex(booking.status);
    const next = EVENT_STEPS[index + 1];
    if (!next) return;
    // Forward-only, one step at a time — no skipping, no going back.
    if (next === "Completed") {
      setCompleteTarget(booking);
      return;
    }
    actions.updateBookingStatus(booking.id, next);
    toast.success(`${booking.ref} moved to ${next}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Confirmed Events"
        description="Move each event forward one step at a time: Confirmed → Preparation → In Progress → Completed."
      />

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
        <TabsList className="rounded-full">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="rounded-full">
              {t.label} ({grouped[t.value].length})
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {visible.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={`No ${tab} events`}
          description={
            tab === "upcoming"
              ? "Accepted booking requests will appear here as upcoming events."
              : tab === "ongoing"
                ? "Events you move to “In Progress” will show here while they run."
                : "Finished events will be listed here with their payment status."
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((booking) => {
            const index = eventStepIndex(booking.status);
            const next = EVENT_STEPS[index + 1];
            return (
              <Card
                key={booking.id}
                className="rounded-3xl border-border/80 bg-card/90 shadow-xs"
              >
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <CustomerCell booking={booking} data={data} />
                    {booking.status === "Completed" ? (
                      <StatusBadge
                        status={
                          booking.paymentStatus === "Paid"
                            ? "Paid"
                            : "Awaiting Payment"
                        }
                      />
                    ) : next ? (
                      <Button
                        type="button"
                        size="sm"
                        className="rounded-full"
                        onClick={() => advance(booking)}
                      >
                        {next === "Completed" ? (
                          <CheckCircle2 aria-hidden="true" />
                        ) : (
                          <ArrowRight aria-hidden="true" />
                        )}
                        Move to {next}
                      </Button>
                    ) : null}
                  </div>
                  <BookingMeta booking={booking} data={data} />
                  <EventStepper status={booking.status} />
                  {booking.status === "Completed" &&
                  booking.paymentStatus !== "Paid" ? (
                    <p className="text-xs text-muted-foreground">
                      Payment unlocks for the customer now that the event is
                      completed — it will appear in Payments once settled.
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={completeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setCompleteTarget(null);
        }}
        title={`Mark ${completeTarget?.ref ?? ""} as completed?`}
        description="This finishes the event and unlocks the customer's “Pay in Full” option. It can't be moved back."
        confirmLabel="Mark completed"
        onConfirm={() => {
          if (!completeTarget) return;
          actions.updateBookingStatus(completeTarget.id, "Completed");
          toast.success(`${completeTarget.ref} completed`);
        }}
      />
    </div>
  );
}
