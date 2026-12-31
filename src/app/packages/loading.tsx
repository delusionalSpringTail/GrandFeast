import { PackageCardSkeleton } from "@/components/packages/package-card";

export default function PackagesLoading() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8" aria-busy="true">
      <div className="h-10 w-72 animate-pulse rounded-xl bg-accent" />
      <div className="mt-4 h-5 w-96 max-w-full animate-pulse rounded bg-accent" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <PackageCardSkeleton key={i} />
        ))}
      </div>
    </main>
  );
}
