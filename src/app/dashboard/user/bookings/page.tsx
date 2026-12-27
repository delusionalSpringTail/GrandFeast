import type { Metadata } from "next";

import { UserBookings } from "@/components/dashboard/user/bookings";

export const metadata: Metadata = { title: "My Bookings · GrandFeast" };

export default function Page() {
  return <UserBookings />;
}
