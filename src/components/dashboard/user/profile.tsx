"use client";

import { useState } from "react";
import { Briefcase, Clock } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import { DEMO_CUSTOMER_ID } from "@/lib/dashboard/mock-data";
import type { DashboardUser } from "@/lib/dashboard/types";
import {
  DetailRow,
  PageHeader,
  initials,
  inputCls,
  labelCls,
} from "../admin/shared";
import { useCustomerScope } from "./shared";

/**
 * Customer profile.
 *
 * TODO(real-db): persist name/phone/image through Better Auth `updateUser`
 * once the dashboard reads the real session user, and wire the manager
 * request button to the requestManagerRole server action. Deliberately
 * NOT mutating the real signed-in account with demo persona data.
 */
export function UserProfile() {
  const { actions, bookings, transactions, me } = useCustomerScope();
  const [form, setForm] = useState(() => ({
    name: me?.name ?? "",
    phone: me?.phone ?? "",
    image: me?.image ?? "",
  }));

  if (!me) return null;

  const totalPaid = transactions
    .filter((t) => t.status === "Successful")
    .reduce((sum, t) => sum + t.amount, 0);

  function save() {
    if (form.name.trim().length < 2) {
      toast.error("Please enter your full name");
      return;
    }
    const phone = form.phone.trim();
    if (phone && !/^\+?[0-9\s\-()]{7,20}$/.test(phone)) {
      toast.error("Enter a valid phone number, e.g. +880 1XXX-XXXXXX");
      return;
    }
    actions.updateUserProfile(DEMO_CUSTOMER_ID, {
      name: form.name.trim(),
      phone: phone || undefined,
      image: form.image.trim() || undefined,
    } satisfies Partial<DashboardUser>);
    toast.success("Profile saved");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile Management"
        description="Your contact details for managers, plus your account summary."
      />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">Personal details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar className="size-16 shrink-0">
                {form.image.trim() ? (
                  <AvatarImage src={form.image.trim()} alt="" />
                ) : null}
                <AvatarFallback className="bg-accent text-lg font-semibold text-accent-foreground">
                  {initials(form.name || me.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">
                  {me.name}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {me.email}
                </p>
                <span className="mt-1.5 inline-block">
                  <StatusBadge status="Active" />
                </span>
              </div>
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
                Paste an image link — the preview above updates as you type.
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
              className="h-11 rounded-full px-6"
              onClick={save}
            >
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
                    {formatDate(me.joinedAt)}
                  </span>
                </DetailRow>
                <DetailRow label="Bookings">
                  <span className="tabular-nums">{bookings.length}</span>
                </DetailRow>
                <DetailRow label="Total paid">
                  <span className="tabular-nums">
                    {formatCurrency(totalPaid)}
                  </span>
                </DetailRow>
              </dl>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Briefcase aria-hidden="true" className="size-4" />
                Catering manager access
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {me.managerRequest ? (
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
                    className="h-11 w-full rounded-full"
                    onClick={() => {
                      actions.requestManagerAccess(DEMO_CUSTOMER_ID);
                      toast.success(
                        "Manager access requested — an admin will review it",
                      );
                    }}
                  >
                    Request Manager Access
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
