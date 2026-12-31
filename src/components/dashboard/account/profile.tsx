"use client";

import { useRef, useState } from "react";
import { Briefcase, Camera, Clock, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { useSession } from "@/lib/auth-client";
import { uploadImageToImgBB } from "@/lib/imgbb";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  fetchCustomerAnalytics,
  fetchMe,
  requestManagerAccess,
  updateMe,
  useApiResource,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import type { UserRole } from "@/lib/dashboard/types";
import {
  DetailRow,
  PageHeader,
  initials,
  inputCls,
  labelCls,
} from "../admin/shared";
import { DashboardError, DashboardLoading } from "../user/shared";

/** Same phone rule as registration: 7–20 chars, at least 7 digits. */
function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!/^\+?[0-9\s\-()]+$/.test(trimmed)) return false;
  if (trimmed.length < 7 || trimmed.length > 20) return false;
  return trimmed.replace(/\D/g, "").length >= 7;
}

/**
 * Photo picker shared by the account and manager profiles: validates
 * JPG/PNG/WebP ≤2MB (same as registration), uploads to imgbb, and hands
 * the hosted URL back. The URL is only persisted when the form saves.
 */
export function PhotoUploadButton({
  onUploaded,
  disabled,
}: {
  onUploaded: (url: string) => void;
  disabled?: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image size must be 2MB or less.");
      return;
    }
    setUploading(true);
    try {
      const url = await uploadImageToImgBB(file);
      onUploaded(url);
      toast.success("Photo uploaded — save changes to apply it");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Photo upload failed. Please retry.",
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Upload profile photo"
        onChange={(e) => void handleChange(e)}
      />
      <Button
        type="button"
        variant="outline"
        disabled={disabled || uploading}
        className="h-9 rounded-full px-4 text-xs"
        onClick={() => fileInputRef.current?.click()}
      >
        {uploading ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        ) : (
          <Camera aria-hidden="true" />
        )}
        {uploading ? "Uploading…" : "Change photo"}
      </Button>
    </>
  );
}

/**
 * Shared account profile for customers and admins (managers keep their
 * business+personal profile page). Identity from GET /api/me, saved via
 * PATCH /api/me; the Better Auth session is refetched after saving so
 * the navbar pill updates immediately (cookie cache is disabled, so the
 * refetch reads the fresh row). Manager access request for customers
 * via POST /api/me/manager-request.
 */
export function AccountProfile({ role }: { role: Extract<UserRole, "user" | "admin"> }) {
  const { data: session, refetch: refetchSession } = useSession();
  const meRes = useApiResource("me", fetchMe);
  const statsRes = useApiResource(
    role === "user" ? "customer-analytics" : "customer-analytics-skip",
    role === "user"
      ? fetchCustomerAnalytics
      : async () => ({
          totalBookings: 0,
          pendingRequests: 0,
          confirmedBookings: 0,
          completedEvents: 0,
          totalAmountPaid: 0,
          successfulTransactions: 0,
          awaitingPayment: { count: 0, amount: 0 },
          bookingStatusDistribution: [],
          monthlyTrend: [],
          recentBookings: [],
        }),
  );
  const me = meRes.data;
  const [form, setForm] = useState({ name: "", phone: "", image: "" });
  const [formSeededFor, setFormSeededFor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);

  if (me && formSeededFor !== me.id) {
    setForm({
      name: me.name ?? "",
      phone: me.phone ?? "",
      image: me.image ?? "",
    });
    setFormSeededFor(me.id);
  }

  if (meRes.loading && !me) {
    return <DashboardLoading label="Loading your profile" />;
  }
  if (meRes.error && !me) {
    return (
      <DashboardError message={meRes.error} onRetry={() => void meRes.refetch()} />
    );
  }
  if (!me) return null;

  const totalPaid = statsRes.data?.totalAmountPaid ?? 0;
  const bookingsCount = statsRes.data?.totalBookings ?? 0;
  const managerRequest =
    me.managerRequest || Boolean(session?.user?.managerRequest);

  async function save() {
    if (saving || !me) return;
    if (form.name.trim().length < 2) {
      toast.error("Please enter your full name");
      return;
    }
    const phone = form.phone.trim();
    if (phone && !isValidPhone(phone)) {
      toast.error("Enter a valid phone number, e.g. +880 1XXX-XXXXXX");
      return;
    }
    setSaving(true);
    try {
      await updateMe({
        name: form.name.trim(),
        phone: phone || null,
        image: form.image.trim() || null,
      });
      toast.success("Profile saved");
      await Promise.all([meRes.refetch(), refetchSession()]);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save profile. Please retry.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function requestManager() {
    if (requesting) return;
    setRequesting(true);
    try {
      await requestManagerAccess();
      toast.success("Manager access requested — an admin will review it");
      await Promise.all([meRes.refetch(), refetchSession()]);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not send the request. Please retry.",
      );
    } finally {
      setRequesting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description={
          role === "admin"
            ? "Your admin account details, as shown across GrandFeast."
            : "Your contact details for managers, plus your account summary."
        }
      />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">Personal details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar className="size-16 shrink-0">
                {form.image.trim() ? (
                  <AvatarImage src={form.image.trim()} alt="" />
                ) : null}
                <AvatarFallback className="bg-accent text-lg font-semibold text-accent-foreground">
                  {initials(form.name || me.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-foreground">{me.name}</p>
                <p className="truncate text-sm text-muted-foreground">{me.email}</p>
                <span className="mt-1.5 inline-flex items-center gap-2">
                  <StatusBadge status="Active" />
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground capitalize">
                    {me.role}
                  </span>
                </span>
              </div>
              <PhotoUploadButton
                disabled={saving}
                onUploaded={(url) =>
                  setForm((prev) => ({ ...prev, image: url }))
                }
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="profile-name" className={labelCls}>
                  Full name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="profile-phone" className={labelCls}>
                  Phone number
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="+880 1XXX-XXXXXX"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-image" className={labelCls}>
                Profile image URL
              </label>
              <input
                id="profile-image"
                type="url"
                value={form.image}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, image: e.target.value }))
                }
                placeholder="https://…"
                className={inputCls}
              />
              <p className="text-xs text-muted-foreground">
                Upload a photo above or paste an image link — the preview
                updates as you type.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-email" className={labelCls}>
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                value={me.email}
                readOnly
                aria-readonly="true"
                className={`${inputCls} cursor-not-allowed bg-muted/50 text-muted-foreground`}
              />
              <p className="text-xs text-muted-foreground">
                Email is tied to your sign-in and can&apos;t be changed here.
              </p>
            </div>

            <Button
              type="button"
              disabled={saving}
              className="h-11 rounded-full px-6"
              onClick={() => void save()}
            >
              {saving ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : null}
              Save changes
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">Account</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border/60">
                <DetailRow label="Role">
                  <span className="capitalize">{me.role}</span>
                </DetailRow>
                <DetailRow label="Member since">
                  <span className="tabular-nums">
                    {me.joinedAt ? formatDate(me.joinedAt) : "—"}
                  </span>
                </DetailRow>
                {role === "user" ? (
                  <>
                    <DetailRow label="Bookings">
                      <span className="tabular-nums">{bookingsCount}</span>
                    </DetailRow>
                    <DetailRow label="Total paid">
                      <span className="tabular-nums">
                        {formatCurrency(totalPaid)}
                      </span>
                    </DetailRow>
                  </>
                ) : null}
              </dl>
            </CardContent>
          </Card>

          {role === "user" ? (
            <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Briefcase aria-hidden="true" className="size-4" />
                  Catering manager access
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {managerRequest ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                      <Clock aria-hidden="true" className="size-3.5" />
                      Manager Request Pending
                    </span>
                    <p className="text-sm text-muted-foreground">
                      An admin is reviewing your request. Once approved,
                      you&apos;ll get the Manager Studio workspace.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">
                      Run a catering business? Request manager access to list
                      packages and receive booking requests on GrandFeast.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={requesting}
                      className="h-11 w-full rounded-full"
                      onClick={() => void requestManager()}
                    >
                      {requesting ? (
                        <LoaderCircle aria-hidden="true" className="animate-spin" />
                      ) : null}
                      Request Manager Access
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
