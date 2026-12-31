"use client";

import { Suspense, use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Clock,
  CreditCard,
  Info,
  MapPin,
  LoaderCircle,
  ReceiptText,
  Star,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { EventStepper } from "@/components/dashboard/event-stepper";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/dashboard/format";
import {
  fetchBooking,
  fetchMyPayments,
  fetchMyReviews,
  submitReview,
  useApiResource,
  verifyPayment,
  type CustomerBooking,
} from "@/lib/dashboard/api-hooks";
import { DetailRow, PageHeader, UserCell } from "../admin/shared";
import {
  CancelBookingButton,
  DashboardError,
  DashboardLoading,
  FixedPriceNote,
  MenuItemsGrouped,
  PayInFullButton,
  isPayable,
} from "./shared";

export function BookingDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<DashboardLoading label="Loading booking" />}>
      <BookingDetailInner params={params} />
    </Suspense>
  );
}

function BookingDetailInner({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const bookingRes = useApiResource(`booking:${id}`, () => fetchBooking(id));
  const paymentsRes = useApiResource("my-payments", fetchMyPayments);
  const reviewsRes = useApiResource("my-reviews", fetchMyReviews);
  // Guard against stale data from a previously viewed booking id.
  const booking = bookingRes.data?.id === id ? bookingRes.data : null;
  const handledReturn = useRef(false);

  // Stripe Checkout return: ?payment=success&session_id=… verifies
  // server-side; ?payment=cancelled just informs. Params are then cleared.
  useEffect(() => {
    const payment = searchParams.get("payment");
    if (!payment || handledReturn.current) return;
    handledReturn.current = true;
    const sessionId = searchParams.get("session_id");
    void (async () => {
      if (payment === "success" && sessionId) {
        try {
          const result = await verifyPayment(sessionId);
          if (result.paid) {
            toast.success("Payment successful — thank you!");
          } else {
            toast.info("Payment is still processing — check back shortly.");
          }
        } catch (err) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Could not verify payment. Please refresh.",
          );
        }
        await Promise.all([bookingRes.refetch(), paymentsRes.refetch()]);
      } else if (payment === "cancelled") {
        toast.info("Checkout cancelled — no charge was made.");
      }
      router.replace(`/dashboard/user/bookings/${id}`, { scroll: false });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, id]);

  if (bookingRes.loading && !booking) {
    return <DashboardLoading label="Loading booking" />;
  }
  if (bookingRes.error && !booking) {
    return (
      <DashboardError
        message={bookingRes.error}
        onRetry={() => void bookingRes.refetch()}
      />
    );
  }
  if (!booking) return null;

  const manager = booking.manager;
  const receipt = (paymentsRes.data ?? []).find(
    (t) => t.bookingId === booking.id && t.status === "Successful",
  );
  const existingReview = (reviewsRes.data ?? []).find(
    (r) => r.bookingId === booking.id,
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
        title={booking.packageName}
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
                {booking.eventType ? (
                  <DetailRow label="Event type">{booking.eventType}</DetailRow>
                ) : null}
                {booking.notes ? (
                  <DetailRow label="Your notes">{booking.notes}</DetailRow>
                ) : null}
              </dl>
              <CancelBookingButton booking={booking} onChanged={bookingRes.refetch} />
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">
                Package &amp; menu
                {booking.categoryName ? (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    {booking.categoryName}
                  </span>
                ) : null}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <MenuItemsGrouped items={booking.menuItems} />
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
                    {booking.pricePerGuest ? formatCurrency(booking.pricePerGuest) : "—"}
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
                    Secure checkout by Stripe.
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

          {booking.status === "Completed" ? (
            <ReviewCard
              booking={booking}
              existingReview={existingReview}
              onSubmitted={reviewsRes.refetch}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** One review per completed booking; shows the existing review if present. */
function ReviewCard({
  booking,
  existingReview,
  onSubmitted,
}: {
  booking: CustomerBooking;
  existingReview?: { rating: number; comment: string; createdAt?: string };
  onSubmitted: () => Promise<void>;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (rating < 1) {
      toast.error("Please choose a star rating");
      return;
    }
    if (!comment.trim()) {
      toast.error("Please write a short review");
      return;
    }
    setSubmitting(true);
    try {
      await submitReview({ bookingId: booking.id, rating, comment: comment.trim() });
      toast.success("Review submitted — thank you!");
      await onSubmitted();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not submit review. Please retry.",
      );
      // Already-reviewed (409) etc.: refresh so the existing review shows.
      await onSubmitted();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Star aria-hidden="true" className="size-4" />
          {existingReview ? "Your review" : "Review your event"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {existingReview ? (
          <>
            <p
              className="flex items-center gap-1"
              aria-label={`Rated ${existingReview.rating} out of 5`}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  aria-hidden="true"
                  className={`size-5 ${
                    star <= existingReview.rating
                      ? "fill-accent text-accent-foreground"
                      : "text-muted-foreground/40"
                  }`}
                />
              ))}
              <span className="ml-1 text-sm font-medium tabular-nums">
                {existingReview.rating}/5
              </span>
            </p>
            <p className="text-sm text-muted-foreground">{existingReview.comment}</p>
            {existingReview.createdAt ? (
              <p className="text-xs text-muted-foreground">
                Reviewed {formatDate(existingReview.createdAt)}
              </p>
            ) : null}
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              How was {booking.packageName}? Your review helps other customers
              choose a caterer.
            </p>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  onClick={() => setRating(star)}
                  className="rounded-full p-1 transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <Star
                    aria-hidden="true"
                    className={`size-6 ${
                      star <= rating
                        ? "fill-accent text-accent-foreground"
                        : "text-muted-foreground/40"
                    }`}
                  />
                </button>
              ))}
            </div>
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Food, service, presentation…"
              rows={3}
              maxLength={1000}
              aria-label="Review comment"
              className="rounded-xl"
            />
            <Button
              type="button"
              disabled={submitting}
              className="h-11 w-full rounded-full"
              onClick={() => void submit()}
            >
              {submitting ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : null}
              Submit review
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
