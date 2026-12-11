import {
  Twitter,
  Linkedin,
  Mail,
  Globe,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import type { ReferrerBreakdownPoint } from "@/types";
import { cn } from "@/lib/utils";

interface TopReferrersChartProps {
  data: ReferrerBreakdownPoint[];
}

export function TopReferrersChart({ data }: TopReferrersChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-on-surface-variant font-medium">
        No referrer traffic recorded yet.
      </div>
    );
  }

  const getIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes("twitter") || n.includes("x")) {
      return {
        icon: Twitter,
        bgColor: "bg-[#1DA1F2]/10 text-[#1DA1F2]",
      };
    }
    if (n.includes("linkedin")) {
      return {
        icon: Linkedin,
        bgColor: "bg-[#0077B5]/10 text-[#0077B5]",
      };
    }
    if (n.includes("newsletter") || n.includes("mail") || n.includes("email")) {
      return {
        icon: Mail,
        bgColor: "bg-primary/10 text-primary dark:bg-primary-fixed/20 dark:text-primary-fixed-dim",
      };
    }
    return {
      icon: Globe,
      bgColor: "bg-surface-container text-on-surface-variant",
    };
  };

  const formatClicks = (clicks: number) => {
    if (clicks >= 1000) return `${(clicks / 1000).toFixed(1)}k`;
    return clicks.toString();
  };

  return (
    <div className="space-y-4">
      {data.map((item) => {
        const { icon: Icon, bgColor } = getIcon(item.name);
        const change = item.change ?? 0;
        const isPositive = change > 0;
        const isNegative = change < 0;

        return (
          <div
            key={item.name}
            className="flex items-center gap-4 p-3 hover:bg-surface-container-low dark:hover:bg-surface-container/20 rounded-xl transition-all duration-200 group border border-transparent hover:border-outline-variant/10"
          >
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-xs", bgColor)}>
              <Icon className="w-5 h-5" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-on-surface truncate">{item.name}</p>
              <p className="text-xs text-on-surface-variant dark:text-outline-variant font-medium mt-0.5">
                {formatClicks(item.clicks)} clicks
              </p>
            </div>

            {item.change !== undefined && (
              <div className="flex items-center gap-1 font-bold text-xs">
                {isPositive && (
                  <span className="text-success flex items-center gap-0.5">
                    <TrendingUp className="w-3.5 h-3.5" />
                    +{change}%
                  </span>
                )}
                {isNegative && (
                  <span className="text-error flex items-center gap-0.5">
                    <TrendingDown className="w-3.5 h-3.5" />
                    {change}%
                  </span>
                )}
                {!isPositive && !isNegative && (
                  <span className="text-on-surface-variant flex items-center gap-0.5">
                    <Minus className="w-3.5 h-3.5" />
                    {change}%
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
