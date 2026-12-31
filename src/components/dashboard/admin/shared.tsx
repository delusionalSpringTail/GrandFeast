"use client";

import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  Briefcase,
  CakeSlice,
  Coffee,
  Fish,
  Flame,
  Heart,
  Leaf,
  PartyPopper,
  Search,
  Sparkles,
  UtensilsCrossed,
  Wine,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DashboardUser } from "@/lib/dashboard/types";

export const inputCls =
  "h-10 w-full rounded-xl border border-input bg-transparent px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";
export const labelCls = "text-sm font-medium text-foreground";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Heart,
  Briefcase,
  PartyPopper,
  UtensilsCrossed,
  Flame,
  CakeSlice,
  Sparkles,
  Leaf,
  Fish,
  Coffee,
  Wine,
};

export function CategoryIcon({
  icon,
  className,
}: {
  icon: string;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[icon] ?? UtensilsCrossed;
  return <Icon aria-hidden="true" className={className} />;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function UserCell({
  user,
  sub,
}: {
  user?: DashboardUser;
  sub?: string;
}) {
  if (!user) return <span className="text-muted-foreground">Unknown</span>;
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <Avatar className="size-9 shrink-0">
        {user.image ? <AvatarImage src={user.image} alt="" /> : null}
        <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
          {initials(user.name)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0">
        <span className="block truncate font-medium text-foreground">
          {user.name}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {sub ?? user.email}
        </span>
      </span>
    </span>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  className?: string;
}) {
  return (
    <label className={cn("relative block min-w-0", className)}>
      <span className="sr-only">{label}</span>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(inputCls, "pl-9")}
      />
    </label>
  );
}

export function FilterSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <label className={cn("block min-w-0", className)}>
      <span className="sr-only">{label}</span>
      <Select
        items={options}
        value={value}
        onValueChange={(v) => onChange(String(v))}
      >
        <SelectTrigger aria-label={label} className="h-10 w-full rounded-xl">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

export function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-foreground">
        {children}
      </dd>
    </div>
  );
}

export const tableWrapCls =
  "overflow-x-auto rounded-3xl border border-border/80 bg-card/90 shadow-xs";

// Loading/error states are shared with the customer dashboard.
export { DashboardError, DashboardLoading } from "../user/shared";

/** Debounce a search box before it becomes an API query key. */
export function useDebouncedValue(value: string, delayMs = 300): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/** Toast a mutation failure with the server message when available. */
export function toastMutationError(err: unknown, fallback: string) {
  toast.error(err instanceof Error ? err.message : fallback);
}

/** "2026-12" (analytics monthlyTrend) -> "Dec 26" chart label. */
export function monthLabel(month: string): string {
  const [year, m] = month.split("-").map(Number);
  if (!year || !m) return month;
  return new Date(year, m - 1, 1).toLocaleDateString("en-GB", {
    month: "short",
    year: "2-digit",
  });
}
