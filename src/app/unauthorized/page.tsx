import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export const metadata = { title: "Unauthorized — GrandFeast" };

export default function UnauthorizedPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-24">
      <div className="max-w-md text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <ShieldAlert className="size-7" />
        </span>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">
          This area isn&apos;t for your role
        </h1>
        <p className="mt-3 text-muted-foreground">
          Your account doesn&apos;t have access to that workspace. Head back
          home, or open your own dashboard from the account menu.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
