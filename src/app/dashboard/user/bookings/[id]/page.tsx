import type { Metadata } from "next";

import { BookingDetail } from "@/components/dashboard/user/booking-detail";

export const metadata: Metadata = { title: "Booking Details · GrandFeast" };

export default function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <BookingDetail params={params} />;
}
