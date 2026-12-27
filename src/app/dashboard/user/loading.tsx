import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <span className="sr-only">Loading dashboard</span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton
            key={index}
            aria-hidden="true"
            className="h-32 rounded-3xl motion-reduce:animate-none"
          />
        ))}
      </div>
      <Skeleton
        aria-hidden="true"
        className="h-72 rounded-3xl motion-reduce:animate-none"
      />
    </div>
  );
}
