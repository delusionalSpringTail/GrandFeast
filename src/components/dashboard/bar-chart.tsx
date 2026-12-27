import { cn } from "@/lib/utils";

export interface BarChartDatum {
  label: string;
  value: number;
}

/**
 * Accessible CSS bar chart (no chart dependency). Values are readable
 * text, bars are decorative, and the whole figure has a text summary.
 */
export function BarChart({
  title,
  data,
  formatValue = (value) => String(value),
  className,
}: {
  title: string;
  data: BarChartDatum[];
  formatValue?: (value: number) => string;
  className?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const summary = data
    .map((d) => `${d.label}: ${formatValue(d.value)}`)
    .join(", ");

  return (
    <figure className={cn("min-w-0", className)}>
      <figcaption className="sr-only">
        {title}. {summary}
      </figcaption>
      <div
        aria-hidden="true"
        className="flex h-44 items-end gap-2 sm:gap-3"
      >
        {data.map((datum) => (
          <div
            key={datum.label}
            className="flex min-w-0 flex-1 flex-col items-center gap-2"
          >
            <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
              {formatValue(datum.value)}
            </span>
            <div className="flex h-32 w-full items-end rounded-t-xl bg-muted/50">
              <div
                className="w-full rounded-t-xl bg-primary/85 transition-[height] duration-500 motion-reduce:transition-none"
                style={{
                  height: `${Math.max(4, (datum.value / max) * 100)}%`,
                }}
              />
            </div>
            <span className="max-w-full truncate text-[11px] text-muted-foreground">
              {datum.label}
            </span>
          </div>
        ))}
      </div>
    </figure>
  );
}
