import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type {
  BookingStatus,
  PaymentStatus,
  TransactionStatus,
} from "@/lib/dashboard/types";

export type DashboardStatus =
  | BookingStatus
  | PaymentStatus
  | TransactionStatus
  | "Flagged"
  | "Visible"
  | "Hidden"
  | "Active"
  | "Blocked";

const TONES: Record<string, string> = {
  Pending: "bg-accent text-accent-foreground",
  Confirmed: "bg-primary/12 text-primary",
  Preparation: "bg-primary/12 text-primary",
  "In Progress": "bg-primary text-primary-foreground",
  Completed: "bg-primary/85 text-primary-foreground",
  Cancelled: "bg-muted text-muted-foreground",
  Rejected: "bg-destructive/12 text-destructive",
  Paid: "bg-primary/85 text-primary-foreground",
  Successful: "bg-primary/85 text-primary-foreground",
  "Awaiting Payment": "bg-accent text-accent-foreground",
  Refunded: "bg-muted text-muted-foreground",
  Failed: "bg-destructive/12 text-destructive",
  Flagged: "bg-destructive/12 text-destructive",
  Visible: "bg-primary/12 text-primary",
  Hidden: "bg-muted text-muted-foreground",
  Active: "bg-primary/12 text-primary",
  Blocked: "bg-destructive/12 text-destructive",
};

export function StatusBadge({
  status,
  className,
}: {
  status: DashboardStatus | string;
  className?: string;
}) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "rounded-full border-transparent px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        TONES[status] ?? "bg-muted text-muted-foreground",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status}
    </Badge>
  );
}
