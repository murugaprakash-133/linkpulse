import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type { DeviceBreakdownPoint } from "@/types";

interface DeviceBreakdownChartProps {
  data: DeviceBreakdownPoint[];
}

export function DeviceBreakdownChart({ data }: DeviceBreakdownChartProps) {
  const COLORS: Record<string, string> = {
    Mobile: "var(--primary)",
    Desktop: "var(--secondary)",
    Tablet: "var(--outline)",
  };

  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-xs text-on-surface-variant font-medium">
        No device clicks recorded yet.
      </div>
    );
  }

  const normalized = data.map((item) => ({
    name: item.name,
    count: item.value,
    pct: Math.round((item.value / total) * 100),
  }));
  const topDevice = [...normalized].sort((a, b) => b.count - a.count)[0];

  return (
    <div className="flex flex-col items-center justify-center h-full">
      <div className="h-[200px] w-full relative flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              formatter={(value: any) => [`${value} clicks`, "Count"]}
              contentStyle={{
                backgroundColor: "var(--surface-container-lowest)",
                borderColor: "var(--outline-variant)",
                borderRadius: "8px",
                fontSize: "12px",
                boxShadow: "0px 10px 15px -3px rgba(0, 0, 0, 0.05)",
                color: "var(--on-surface)",
              }}
            />
            <Pie
              data={normalized}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={4}
              dataKey="count"
            >
              {normalized.map((entry, index) => {
                const color = COLORS[entry.name] || "var(--outline)";
                return <Cell key={`cell-${index}`} fill={color} />;
              })}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        <div className="absolute text-center pointer-events-none">
          <span className="text-3xl font-extrabold text-on-surface tracking-tight">
            {topDevice?.pct ?? 0}%
          </span>
          <span className="text-[10px] text-on-surface-variant dark:text-outline-variant font-bold uppercase tracking-wider block mt-0.5">
            {topDevice?.name ?? "Device"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 w-full mt-4 border-t border-outline-variant/20 pt-4">
        {normalized.map((item) => {
          const color = COLORS[item.name] || "var(--outline)";
          return (
            <div key={item.name} className="text-center">
              <p className="text-xs font-mono font-bold" style={{ color }}>
                {item.pct}%
              </p>
              <p className="text-[10px] text-on-surface-variant dark:text-outline-variant font-medium mt-0.5">
                {item.name}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
