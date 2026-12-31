"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, Lock } from "lucide-react";
import { toast } from "sonner";

import { apiFetch, ApiError, type ApiBooking, type ApiPackage } from "@/lib/api-client";
import { useSession } from "@/lib/auth-client";
import { formatCurrency } from "@/lib/dashboard/format";
import { cn } from "@/lib/utils";

const inputCls =
  "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";
const labelCls = "text-sm font-medium";

export function BookingForm({ pkg }: { pkg: ApiPackage }) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [eventType, setEventType] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [venue, setVenue] = useState("");
  const [guestCount, setGuestCount] = useState(pkg.minGuests);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = useMemo(
    () => pkg.pricePerGuest * (Number.isFinite(guestCount) ? guestCount : 0),
    [pkg.pricePerGuest, guestCount],
  );
  const today = new Date().toISOString().slice(0, 10);
  const role = (session?.user as { role?: string } | undefined)?.role;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!eventType.trim()) return setError("Please tell us the event type.");
    if (!eventDate || eventDate < today) return setError("Please choose a future event date.");
    if (!venue.trim()) return setError("Please add the venue or address.");
    if (guestCount < pkg.minGuests || guestCount > pkg.maxGuests) {
      return setError(`Guest count must be between ${pkg.minGuests} and ${pkg.maxGuests}.`);
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<ApiBooking>("/api/bookings", {
        method: "POST",
        body: {
          packageId: pkg.id,
          eventDate,
          eventTime: eventTime || undefined,
          venue: venue.trim(),
          eventType: eventType.trim(),
          guestCount,
          notes: notes.trim() || undefined,
        },
      });
      toast.success("Booking request sent — the manager will review it.");
      router.push(`/dashboard/user/bookings/${res.data.id}`);
      router.refresh();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not send the booking request.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
      <h2 className="text-xl font-semibold tracking-tight">Book this package</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Fixed price, verified by our server. Pay in full only after your
        event is completed.
      </p>

      {isPending ? (
        <div className="mt-6 h-40 animate-pulse rounded-2xl bg-accent" aria-busy="true" />
      ) : !session ? (
        <div className="mt-6 rounded-2xl bg-accent/60 p-5 text-center">
          <Lock className="mx-auto size-6 text-primary" />
          <p className="mt-3 text-sm text-muted-foreground">
            Log in to send a booking request for this package.
          </p>
          <Link
            href={`/login?callbackUrl=/packages/${pkg.id}`}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            Log in to book <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : role && role !== "user" ? (
        <p className="mt-6 rounded-2xl bg-accent/60 p-5 text-sm text-muted-foreground">
          Booking requests are sent from customer accounts. You&apos;re signed
          in as {role === "admin" ? "an admin" : "a catering manager"}.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="eventType" className={labelCls}>Event type</label>
            <input id="eventType" value={eventType} onChange={(e) => setEventType(e.target.value)} placeholder="Wedding, birthday, corporate…" className={cn(inputCls, "mt-1.5")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="eventDate" className={labelCls}>Event date</label>
              <input id="eventDate" type="date" min={today} value={eventDate} onChange={(e) => setEventDate(e.target.value)} className={cn(inputCls, "mt-1.5")} />
            </div>
            <div>
              <label htmlFor="eventTime" className={labelCls}>Time <span className="text-muted-foreground">(optional)</span></label>
              <input id="eventTime" type="time" value={eventTime} onChange={(e) => setEventTime(e.target.value)} className={cn(inputCls, "mt-1.5")} />
            </div>
          </div>
          <div>
            <label htmlFor="venue" className={labelCls}>Venue / address</label>
            <input id="venue" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Hall, area, city" className={cn(inputCls, "mt-1.5")} />
          </div>
          <div>
            <label htmlFor="guestCount" className={labelCls}>
              Guests <span className="font-normal text-muted-foreground">({pkg.minGuests}–{pkg.maxGuests})</span>
            </label>
            <input id="guestCount" type="number" min={pkg.minGuests} max={pkg.maxGuests} value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value))} className={cn(inputCls, "mt-1.5 tabular-nums")} />
          </div>
          <div>
            <label htmlFor="notes" className={labelCls}>Special instructions <span className="font-normal text-muted-foreground">(optional)</span></label>
            <textarea id="notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Allergies, setup notes, timing…" className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
          </div>

          <div className="rounded-2xl bg-accent/60 p-4 text-sm">
            <div className="flex justify-between tabular-nums">
              <span className="text-muted-foreground">{formatCurrency(pkg.pricePerGuest)} × {guestCount || 0} guests</span>
              <span className="font-semibold">{formatCurrency(total)}</span>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Fixed total — the final amount is verified server-side from the
              package price. No advance payment.
            </p>
          </div>

          {error ? (
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
          ) : null}

          <button type="submit" disabled={submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60">
            {submitting ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {submitting ? "Sending request…" : "Send booking request"}
          </button>
        </form>
      )}
    </div>
  );
}
