import { Suspense } from "react";
import type { Metadata } from "next";

import { AdminBookings } from "@/components/dashboard/admin/bookings";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Manage Bookings · GrandFeast" };

export default function Page() {
  return (
    <Suspense
      fallback={
        <div aria-busy="true" className="space-y-4">
          <span className="sr-only">Loading bookings</span>
          <Skeleton aria-hidden="true" className="h-10 w-64 rounded-full motion-reduce:animate-none" />
          <Skeleton aria-hidden="true" className="h-96 w-full rounded-3xl motion-reduce:animate-none" />
        </div>
      }
    >
      <AdminBookings />
    </Suspense>
  );
}
