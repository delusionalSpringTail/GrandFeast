import type { Metadata } from "next";

import { ManagerBookings } from "@/components/dashboard/manager/bookings";

export const metadata: Metadata = { title: "Manage Booking Requests · GrandFeast" };

export default function Page() {
  return <ManagerBookings />;
}
