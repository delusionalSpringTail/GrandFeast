"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LogOut,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  PASSWORD_RULES,
  isValidPassword,
} from "@/app/(auth)/_components/password-checklist";
import { authClient, signOut } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchMe, useApiResource } from "@/lib/dashboard/api-hooks";
import { formatDate } from "@/lib/dashboard/format";
import {
  DetailRow,
  PageHeader,
  inputCls,
  labelCls,
} from "../admin/shared";
import { DashboardError, DashboardLoading } from "../user/shared";

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`${inputCls} pr-11`}
        />
        <button
          type="button"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
          className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-4" />
          ) : (
            <Eye aria-hidden="true" className="size-4" />
          )}
        </button>
      </div>
    </div>
  );
}

/**
 * Account settings for every role: account summary, password change via
 * Better Auth (authClient.changePassword), and sign out. Accounts that
 * only ever signed in with Google have no credential password — Better
 * Auth rejects the change and we explain that instead of a raw error.
 */
export function AccountSettings() {
  const router = useRouter();
  const meRes = useApiResource("me", fetchMe);
  const me = meRes.data;
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [changing, setChanging] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (meRes.loading && !me) {
    return <DashboardLoading label="Loading account settings" />;
  }
  if (meRes.error && !me) {
    return (
      <DashboardError message={meRes.error} onRetry={() => void meRes.refetch()} />
    );
  }
  if (!me) return null;

  async function changePassword() {
    if (changing) return;
    if (!currentPassword) {
      setFormError("Enter your current password.");
      return;
    }
    if (!isValidPassword(newPassword)) {
      setFormError(
        "New password needs 8+ characters with uppercase, lowercase, and a number.",
      );
      return;
    }
    if (newPassword === currentPassword) {
      setFormError("New password must be different from your current password.");
      return;
    }
    if (confirmPassword !== newPassword) {
      setFormError("New passwords do not match.");
      return;
    }
    setFormError(null);
    setChanging(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions,
      });
      if (error) {
        const message = error.message ?? "";
        if (/credential|password.*not.*set|no password|account.*not found/i.test(message)) {
          setFormError(
            "This account signs in with Google and has no password to change. Use “Forgot password” on the login page if you want to set one.",
          );
        } else if (/invalid|incorrect|wrong/i.test(message)) {
          setFormError("Current password is incorrect. Please try again.");
        } else {
          setFormError(message || "Could not change password. Please retry.");
        }
        return;
      }
      toast.success(
        revokeOtherSessions
          ? "Password changed — other sessions signed out"
          : "Password changed",
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setFormError("Could not change password. Please retry.");
    } finally {
      setChanging(false);
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      toast.success("Signed out");
      router.refresh();
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account settings"
        description="Sign-in security and your account summary."
      />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound aria-hidden="true" className="size-4" />
              Change password
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <PasswordField
              id="settings-current-password"
              label="Current password"
              value={currentPassword}
              onChange={setCurrentPassword}
              autoComplete="current-password"
              placeholder="Your current password"
            />
            <PasswordField
              id="settings-new-password"
              label="New password"
              value={newPassword}
              onChange={setNewPassword}
              autoComplete="new-password"
              placeholder="Choose a new password"
            />

            <ul aria-live="polite" className="grid gap-1.5 sm:grid-cols-2">
              {PASSWORD_RULES.map((rule) => {
                const pass = rule.test(newPassword);
                return (
                  <li key={rule.label} className="flex items-center gap-2 text-sm">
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
                        pass
                          ? "font-medium text-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {rule.label}
                    </span>
                  </li>
                );
              })}
            </ul>

            <PasswordField
              id="settings-confirm-password"
              label="Confirm new password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              placeholder="Repeat the new password"
            />

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border/70 bg-muted/40 px-4 py-3">
              <input
                type="checkbox"
                checked={revokeOtherSessions}
                onChange={(e) => setRevokeOtherSessions(e.target.checked)}
                className="mt-0.5 size-4 accent-primary"
              />
              <span className="text-sm">
                <span className="font-medium text-foreground">
                  Sign out other sessions
                </span>
                <span className="block text-muted-foreground">
                  Recommended — every other device will need the new password.
                </span>
              </span>
            </label>

            {formError ? (
              <p
                role="alert"
                className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {formError}
              </p>
            ) : null}

            <Button
              type="button"
              disabled={changing}
              className="h-11 rounded-full px-6"
              onClick={() => void changePassword()}
            >
              {changing ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : null}
              Change password
            </Button>
            <p className="text-xs text-muted-foreground">
              Signed in with Google only? There is no password to change —
              use “Forgot password” on the login page to set one.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">Account</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border/60">
                <DetailRow label="Name">{me.name}</DetailRow>
                <DetailRow label="Email">
                  <span className="break-all">{me.email}</span>
                </DetailRow>
                <DetailRow label="Role">
                  <span className="capitalize">{me.role}</span>
                </DetailRow>
                <DetailRow label="Member since">
                  <span className="tabular-nums">
                    {me.joinedAt ? formatDate(me.joinedAt) : "—"}
                  </span>
                </DetailRow>
              </dl>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">Session</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Sign out of GrandFeast on this device.
              </p>
              <Button
                type="button"
                variant="destructive"
                disabled={signingOut}
                className="h-11 w-full rounded-full"
                onClick={() => void handleSignOut()}
              >
                {signingOut ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                ) : (
                  <LogOut aria-hidden="true" />
                )}
                {signingOut ? "Signing out…" : "Sign out"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
