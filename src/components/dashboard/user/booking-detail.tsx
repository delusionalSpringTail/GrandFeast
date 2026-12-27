"use client";

import { use } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Clock,
  CreditCard,
  Info,
  MapPin,
  ReceiptText,
  Users,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { EventStepper } from "@/components/dashboard/event-stepper";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/dashboard/format";
import { DetailRow, PageHeader, UserCell } from "../admin/shared";
import { FixedPriceNote, packageById, userById } from "../manager/shared";
import {
  CancelBookingButton,
  MenuItemsGrouped,
  PayInFullButton,
  categoryName,
  isPayable,
  useCustomerScope,
} from "./shared";

export function BookingDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data, bookings, transactions } = useCustomerScope();

  const booking = bookings.find((b) => b.id === id);
  if (!booking) notFound();

  const pkg = packageById(data, booking.packageId);
  const manager = userById(data, booking.managerId);
  const receipt = transactions.find(
    (t) => t.bookingId === booking.id && t.status === "Successful",
  );
  const payable = isPayable(booking);
  const paid = booking.paymentStatus === "Paid";

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/user/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to my bookings
      </Link>

      <PageHeader
        title={pkg?.name ?? "Booking details"}
        description={`Booking ${booking.ref} · requested ${formatDate(booking.createdAt)}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={booking.status} />
            <StatusBadge status={booking.paymentStatus} />
          </div>
        }
      />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">Event progress</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {booking.status === "Pending" ? (
                <p className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>
                    Waiting for{" "}
                    {manager?.businessName ?? manager?.name ?? "the manager"} to
                    accept your request. You can cancel while it&apos;s pending.
                  </span>
                </p>
              ) : booking.status === "Cancelled" ||
                booking.status === "Rejected" ? (
                <p className="text-sm text-muted-foreground">
                  This booking is {booking.status.toLowerCase()} and will not
                  go ahead.
                </p>
              ) : (
                <EventStepper status={booking.status} />
              )}
              {booking.rejectionNote ? (
                <p className="rounded-2xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-sm text-destructive">
                  {booking.rejectionNote}
                </p>
              ) : null}
              <dl className="divide-y divide-border/60">
                <DetailRow label="Event date">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <CalendarDays aria-hidden="true" className="size-4" />
                    {formatDate(booking.eventDate)} · {booking.eventTime}
                  </span>
                </DetailRow>
                <DetailRow label="Venue">
                  <span className="inline-flex items-start gap-1.5">
                    <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    {booking.venue}
                  </span>
                </DetailRow>
                <DetailRow label="Guests">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Users aria-hidden="true" className="size-4" />
                    {booking.guestCount}
                  </span>
                </DetailRow>
                {booking.notes ? (
                  <DetailRow label="Your notes">{booking.notes}</DetailRow>
                ) : null}
              </dl>
              <CancelBookingButton booking={booking} />
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">
                Package &amp; menu
                {pkg ? (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    {categoryName(data, pkg.categoryId)}
                  </span>
                ) : null}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {pkg ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    {pkg.description}
                  </p>
                  <MenuItemsGrouped pkg={pkg} />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  This package is no longer listed, but your booking total
                  stays as agreed.
                </p>
              )}
              <Separator />
              <div>
                <h3 className="mb-2 text-sm font-semibold text-foreground">
                  Your caterer
                </h3>
                <UserCell
                  user={manager}
                  sub={manager?.businessName ?? manager?.email}
                />
                {manager?.businessDescription ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {manager.businessDescription}
                  </p>
                ) : null}
                <dl className="mt-2 divide-y divide-border/60">
                  {manager?.businessPhone ?? manager?.phone ? (
                    <DetailRow label="Phone">
                      <span className="tabular-nums">
                        {manager.businessPhone ?? manager.phone}
                      </span>
                    </DetailRow>
                  ) : null}
                  {manager?.businessEmail ?? manager?.email ? (
                    <DetailRow label="Email">
                      {manager.businessEmail ?? manager.email}
                    </DetailRow>
                  ) : null}
                  {manager?.businessAddress ? (
                    <DetailRow label="Address">
                      {manager.businessAddress}
                    </DetailRow>
                  ) : null}
                </dl>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">Fixed total</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <dl className="divide-y divide-border/60">
                <DetailRow label="Price per guest">
                  <span className="tabular-nums">
                    {pkg ? formatCurrency(pkg.pricePerGuest) : "—"}
                  </span>
                </DetailRow>
                <DetailRow label="Guests">
                  <span className="tabular-nums">{booking.guestCount}</span>
                </DetailRow>
                <DetailRow label="Total amount">
                  <span className="text-base font-semibold tabular-nums">
                    {formatCurrency(booking.totalAmount)}
                  </span>
                </DetailRow>
                <DetailRow label="Payment">
                  <StatusBadge status={booking.paymentStatus} />
                </DetailRow>
              </dl>
              <FixedPriceNote />
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard aria-hidden="true" className="size-4" />
                Payment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {paid ? (
                <>
                  <p className="flex items-start gap-2 rounded-2xl border border-border/80 bg-accent/50 px-4 py-3 text-sm text-accent-foreground">
                    <BadgeCheck
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />
                    <span>
                      Paid in full — thank you! Your receipt is below.
                    </span>
                  </p>
                  {receipt ? (
                    <dl className="divide-y divide-border/60">
                      <DetailRow label="Receipt">
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <ReceiptText aria-hidden="true" className="size-4" />
                          {receipt.ref}
                        </span>
                      </DetailRow>
                      <DetailRow label="Amount">
                        <span className="tabular-nums">
                          {formatCurrency(receipt.amount)}
                        </span>
                      </DetailRow>
                      <DetailRow label="Method">{receipt.method}</DetailRow>
                      <DetailRow label="Paid on">
                        <span className="tabular-nums">
                          {formatDateTime(receipt.createdAt)}
                        </span>
                      </DetailRow>
                      <DetailRow label="Status">
                        <StatusBadge status={receipt.status} />
                      </DetailRow>
                    </dl>
                  ) : null}
                </>
              ) : payable ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Your event is completed. Settle the fixed total of{" "}
                    <span className="font-semibold text-foreground tabular-nums">
                      {formatCurrency(booking.totalAmount)}
                    </span>{" "}
                    to close this booking.
                  </p>
                  <PayInFullButton
                    booking={booking}
                    size="default"
                    className="h-11 w-full"
                  />
                  <p className="text-xs text-muted-foreground">
                    Demo checkout — no real charge is made yet.
                  </p>
                </>
              ) : (
                <p className="flex items-start gap-2 rounded-2xl border border-border/80 bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
                  <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>
                    Payment unlocks once your event is completed — nothing to
                    pay now. You&apos;ll pay the fixed total of{" "}
                    <span className="font-medium text-foreground tabular-nums">
                      {formatCurrency(booking.totalAmount)}
                    </span>{" "}
                    in full after the event.
                  </span>
                </p>
              )}
              <Link
                href="/dashboard/user/bookings"
                className={`${buttonVariants({ variant: "outline" })} w-full rounded-full`}
              >
                All my bookings
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
