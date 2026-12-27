"use client";

import { useState } from "react";
import { Building2, UserRound } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { DEMO_MANAGER_ID } from "@/lib/dashboard/mock-data";
import type { DashboardUser } from "@/lib/dashboard/types";
import { initials, inputCls, labelCls, PageHeader } from "../admin/shared";
import { useManagerScope } from "./shared";

/**
 * Manager profile: business + personal details.
 *
 * TODO(real-db): persist business fields to the manager profile record and
 * sync personal name/phone/image through Better Auth `updateUser` once the
 * dashboard reads the real session user. Deliberately NOT calling
 * authClient.updateUser here — the demo persona must not mutate the real
 * signed-in account with seeded data.
 */
export function ManagerProfile() {
  const { actions, me } = useManagerScope();
  const [business, setBusiness] = useState(() => ({
    businessName: me?.businessName ?? "",
    businessDescription: me?.businessDescription ?? "",
    businessPhone: me?.businessPhone ?? "",
    businessEmail: me?.businessEmail ?? "",
    businessAddress: me?.businessAddress ?? "",
    coverImage: me?.coverImage ?? "",
  }));
  const [personal, setPersonal] = useState(() => ({
    name: me?.name ?? "",
    phone: me?.phone ?? "",
    image: me?.image ?? "",
  }));

  if (!me) return null;

  function saveBusiness() {
    if (!business.businessName.trim()) {
      toast.error("Business name is required");
      return;
    }
    actions.updateUserProfile(DEMO_MANAGER_ID, {
      businessName: business.businessName.trim(),
      businessDescription: business.businessDescription.trim() || undefined,
      businessPhone: business.businessPhone.trim() || undefined,
      businessEmail: business.businessEmail.trim() || undefined,
      businessAddress: business.businessAddress.trim() || undefined,
      coverImage: business.coverImage.trim() || undefined,
    } satisfies Partial<DashboardUser>);
    toast.success("Business profile saved");
  }

  function savePersonal() {
    if (personal.name.trim().length < 2) {
      toast.error("Please enter your full name");
      return;
    }
    actions.updateUserProfile(DEMO_MANAGER_ID, {
      name: personal.name.trim(),
      phone: personal.phone.trim() || undefined,
      image: personal.image.trim() || undefined,
    } satisfies Partial<DashboardUser>);
    toast.success("Personal profile saved");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile Management"
        description="How customers see your catering business, and your personal account details."
      />

      <Tabs defaultValue="business">
        <TabsList className="rounded-full">
          <TabsTrigger value="business" className="rounded-full">
            <Building2 aria-hidden="true" />
            Business profile
          </TabsTrigger>
          <TabsTrigger value="personal" className="rounded-full">
            <UserRound aria-hidden="true" />
            Personal profile
          </TabsTrigger>
        </TabsList>

        <TabsContent value="business" className="mt-4">
          <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">Business profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {business.coverImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={business.coverImage}
                  alt="Business cover preview"
                  className="h-40 w-full rounded-2xl border border-border/80 object-cover"
                />
              ) : null}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="biz-name" className={labelCls}>
                    Business name
                  </label>
                  <input
                    id="biz-name"
                    value={business.businessName}
                    onChange={(e) =>
                      setBusiness({ ...business, businessName: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="biz-desc" className={labelCls}>
                    Description
                  </label>
                  <Textarea
                    id="biz-desc"
                    value={business.businessDescription}
                    onChange={(e) =>
                      setBusiness({
                        ...business,
                        businessDescription: e.target.value,
                      })
                    }
                    rows={3}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="biz-phone" className={labelCls}>
                    Contact phone
                  </label>
                  <input
                    id="biz-phone"
                    type="tel"
                    autoComplete="tel"
                    value={business.businessPhone}
                    onChange={(e) =>
                      setBusiness({ ...business, businessPhone: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="biz-email" className={labelCls}>
                    Contact email
                  </label>
                  <input
                    id="biz-email"
                    type="email"
                    autoComplete="email"
                    value={business.businessEmail}
                    onChange={(e) =>
                      setBusiness({ ...business, businessEmail: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="biz-address" className={labelCls}>
                    Address
                  </label>
                  <input
                    id="biz-address"
                    autoComplete="street-address"
                    value={business.businessAddress}
                    onChange={(e) =>
                      setBusiness({
                        ...business,
                        businessAddress: e.target.value,
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="biz-cover" className={labelCls}>
                    Cover image URL
                  </label>
                  <input
                    id="biz-cover"
                    type="url"
                    value={business.coverImage}
                    onChange={(e) =>
                      setBusiness({ ...business, coverImage: e.target.value })
                    }
                    placeholder="https://…"
                    className={inputCls}
                  />
                </div>
              </div>
              <Button
                type="button"
                className="rounded-full"
                onClick={saveBusiness}
              >
                Save business profile
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="personal" className="mt-4">
          <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">Personal profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="size-14">
                  {personal.image ? (
                    <AvatarImage src={personal.image} alt="" />
                  ) : null}
                  <AvatarFallback className="bg-accent font-semibold text-accent-foreground">
                    {initials(personal.name || me.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">
                    {me.name}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {me.email}
                  </p>
                  <span className="mt-1 inline-flex rounded-full bg-primary/12 px-2.5 py-0.5 text-[11px] font-semibold text-primary capitalize">
                    {me.role}
                  </span>
                </div>
                {me.isBlocked ? <StatusBadge status="Blocked" /> : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="personal-name" className={labelCls}>
                    Full name
                  </label>
                  <input
                    id="personal-name"
                    autoComplete="name"
                    value={personal.name}
                    onChange={(e) =>
                      setPersonal({ ...personal, name: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="personal-phone" className={labelCls}>
                    Phone
                  </label>
                  <input
                    id="personal-phone"
                    type="tel"
                    autoComplete="tel"
                    value={personal.phone}
                    onChange={(e) =>
                      setPersonal({ ...personal, phone: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="personal-email" className={labelCls}>
                    Email (read-only)
                  </label>
                  <input
                    id="personal-email"
                    type="email"
                    value={me.email}
                    readOnly
                    aria-readonly="true"
                    className={`${inputCls} cursor-not-allowed opacity-60`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="personal-image" className={labelCls}>
                    Avatar image URL
                  </label>
                  <input
                    id="personal-image"
                    type="url"
                    value={personal.image}
                    onChange={(e) =>
                      setPersonal({ ...personal, image: e.target.value })
                    }
                    placeholder="https://…"
                    className={inputCls}
                  />
                </div>
              </div>
              <Button
                type="button"
                className="rounded-full"
                onClick={savePersonal}
              >
                Save personal profile
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
