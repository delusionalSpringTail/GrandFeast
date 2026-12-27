/**
 * Single place for dashboard formatting. Currency is Bangladeshi taka
 * with lakh-style grouping (৳1,25,000) — change locale/currency here only.
 */

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
});

export function formatCurrency(amount: number): string {
  // en-IN renders "₹"-style narrow symbol for BDT as ৳ in modern ICU;
  // normalize defensively so the taka sign always shows.
  return currencyFormatter.format(amount).replace(/^BDT\s?/, "৳");
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateFormatter.format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateTimeFormatter.format(date);
}
