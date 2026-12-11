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

  return (
    <div className="flex flex-col items-center justify-center h-full">
      <div className="h-[200px] w-full relative flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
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
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={4}
              dataKey="value"
            >
              {data.map((entry, index) => {
                const color = COLORS[entry.name] || "var(--outline)";
                return <Cell key={`cell-${index}`} fill={color} />;
              })}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        <div className="absolute text-center pointer-events-none">
          <span className="text-3xl font-extrabold text-on-surface tracking-tight">
            {data.find((d) => d.name === "Mobile")?.value || 0}%
          </span>
          <span className="text-[10px] text-on-surface-variant dark:text-outline-variant font-bold uppercase tracking-wider block mt-0.5">
            Mobile
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 w-full mt-4 border-t border-outline-variant/20 pt-4">
        {data.map((item) => {
          const color = COLORS[item.name] || "var(--outline)";
          return (
            <div key={item.name} className="text-center">
              <p className="text-xs font-mono font-bold" style={{ color }}>
                {item.value}%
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
