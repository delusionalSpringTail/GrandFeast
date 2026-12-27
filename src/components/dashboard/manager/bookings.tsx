"use client";

import { useMemo, useState } from "react";
import { Inbox } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/dashboard/empty-state";
import type { Booking } from "@/lib/dashboard/types";
import { PageHeader } from "../admin/shared";
import {
  BookingMeta,
  BookingRequestActions,
  CustomerCell,
  FixedPriceNote,
  RejectBookingDialog,
  useManagerScope,
} from "./shared";

export function ManagerBookings() {
  const { data, bookings } = useManagerScope();
  const [tab, setTab] = useState("pending");
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);

  const sorted = useMemo(
    () =>
      [...bookings].sort((a, b) =>
        `${a.eventDate}T${a.eventTime}`.localeCompare(
          `${b.eventDate}T${b.eventTime}`,
        ),
      ),
    [bookings],
  );
  const pending = sorted.filter((b) => b.status === "Pending");
  const visible = tab === "pending" ? pending : sorted;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Booking Requests"
        description="Incoming requests for your packages — accept to confirm the event, or reject with a note."
      />

      <FixedPriceNote />

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
        <TabsList className="rounded-full">
          <TabsTrigger value="pending" className="rounded-full">
            Pending ({pending.length})
          </TabsTrigger>
          <TabsTrigger value="all" className="rounded-full">
            All bookings ({sorted.length})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {visible.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={
            tab === "pending" ? "No pending requests" : "No bookings yet"
          }
          description={
            tab === "pending"
              ? "You're all caught up — new requests will land here."
              : "Bookings for your packages will appear here."
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((booking) => (
            <Card
              key={booking.id}
              className="rounded-3xl border-border/80 bg-card/90 shadow-xs"
            >
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <CustomerCell booking={booking} data={data} />
                  <BookingRequestActions
                    booking={booking}
                    onReject={setRejectTarget}
                  />
                </div>
                <BookingMeta booking={booking} data={data} />
                {booking.notes ? (
                  <p className="rounded-2xl bg-muted/60 px-3.5 py-2.5 text-sm text-muted-foreground">
                    “{booking.notes}”
                  </p>
                ) : null}
                {booking.status === "Rejected" && booking.rejectionNote ? (
                  <p className="text-xs text-muted-foreground">
                    Your rejection note: “{booking.rejectionNote}”
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <RejectBookingDialog
        booking={rejectTarget}
        onClose={() => setRejectTarget(null)}
      />
    </div>
  );
}
