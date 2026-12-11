import type { CountryBreakdownPoint } from "@/types";

interface GeographyChartProps {
  data: CountryBreakdownPoint[];
}

export function GeographyChart({ data }: GeographyChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-on-surface-variant font-medium">
        No geographic click data recorded yet.
      </div>
    );
  }

  const maxClicks = Math.max(...data.map((item) => item.clicks), 1);

  const formatClicks = (clicks: number) => {
    if (clicks >= 1000) return `${(clicks / 1000).toFixed(1)}k`;
    return clicks.toString();
  };

  return (
    <div className="space-y-5">
      {data.map((item) => {
        const percentage = Math.floor((item.clicks / maxClicks) * 100);
        return (
          <div key={item.name} className="group">
            <div className="flex justify-between text-xs font-semibold mb-1.5 text-on-surface">
              <span className="group-hover:text-primary dark:group-hover:text-primary-fixed-dim transition-colors">
                {item.name}
              </span>
              <span className="font-bold font-mono">{formatClicks(item.clicks)}</span>
            </div>
            <div className="w-full bg-surface-container-low dark:bg-surface-container/30 rounded-full h-2 overflow-hidden border border-outline-variant/10">
              <div
                className="bg-primary h-full rounded-full transition-all duration-500 ease-out group-hover:bg-primary-container"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
