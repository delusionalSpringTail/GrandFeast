/**
 * Dashboard domain types.
 *
 * TODO(real-db): these shapes mirror the planned Mongo collections
 * (`categories`, `packages`, `bookings`, `transactions`, plus Better Auth
 * `user`). When real tables land, keep these types and swap the seeded
 * store in `data-store-provider.tsx` for API/server-action calls.
 */

export type UserRole = "user" | "admin" | "manager";

/** Legacy `staff`/missing roles count as regular users everywhere. */
export function normalizeRole(role: string | null | undefined): UserRole {
  return role === "admin" || role === "manager" ? role : "user";
}

export type BookingStatus =
  | "Pending"
  | "Confirmed"
  | "Preparation"
  | "In Progress"
  | "Completed"
  | "Cancelled"
  | "Rejected";

export type PaymentStatus =
  | "Paid"
  | "Awaiting Payment"
  | "Refunded"
  | "Failed"
  | "Pending";

export type TransactionStatus =
  | "Successful"
  | "Pending"
  | "Failed"
  | "Refunded";

export type MenuItemCategory =
  | "Starter"
  | "Main"
  | "Dessert"
  | "Drink"
  | "Side";

export interface Category {
  id: string;
  name: string;
  description: string;
  /** Lucide icon name, e.g. "Heart" — mapped to a component in the UI. */
  icon: string;
  imageUrl?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuItemCategory;
  description: string;
  dietaryTag?: string;
}

export interface CateringPackage {
  id: string;
  managerId: string;
  categoryId: string;
  name: string;
  description: string;
  /** Fixed price per guest in BDT — never negotiated. */
  pricePerGuest: number;
  minGuests: number;
  maxGuests: number;
  visible: boolean;
  imageUrl?: string;
  menuItems: MenuItem[];
  dietaryTags: string[];
  rating?: number;
}

export interface DashboardUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  image?: string;
  role: UserRole;
  managerRequest: boolean;
  isBlocked: boolean;
  joinedAt: string;
  // Manager business profile (managers only).
  businessName?: string;
  businessDescription?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  coverImage?: string;
}

export interface Booking {
  id: string;
  ref: string;
  customerId: string;
  managerId: string;
  packageId: string;
  /** ISO date (yyyy-mm-dd). */
  eventDate: string;
  eventTime: string;
  venue: string;
  guestCount: number;
  notes?: string;
  status: BookingStatus;
  /** Fixed total: package pricePerGuest × guestCount at request time. */
  totalAmount: number;
  paymentStatus: PaymentStatus;
  flagged?: boolean;
  reportNote?: string;
  rejectionNote?: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  ref: string;
  bookingId: string;
  customerId: string;
  managerId: string;
  amount: number;
  status: TransactionStatus;
  method: string;
  createdAt: string;
}

export interface DashboardData {
  users: DashboardUser[];
  categories: Category[];
  packages: CateringPackage[];
  bookings: Booking[];
  transactions: Transaction[];
}
