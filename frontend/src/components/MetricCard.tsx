import { ArrowUpRight, ArrowDownRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeType?: "increase" | "decrease" | "neutral";
  icon: LucideIcon;
  iconColor?: "primary" | "secondary" | "warning" | "success" | "error";
  className?: string;
}

export function MetricCard({
  title,
  value,
  change,
  changeType = "increase",
  icon: Icon,
  iconColor = "primary",
  className,
}: MetricCardProps) {
  const isPositive = changeType === "increase";
  const isNegative = changeType === "decrease";

  return (
    <Card className={cn("p-6 hover:border-primary/20 dark:hover:border-primary-fixed-dim/20 transition-all duration-200 group", className)}>
      <div className="flex items-center justify-between mb-4">
        <div
          className={cn(
            "p-2.5 rounded-lg flex items-center justify-center transition-colors duration-200",
            iconColor === "primary" && "bg-primary/5 text-primary dark:bg-primary-fixed/15 dark:text-primary-fixed-dim",
            iconColor === "secondary" && "bg-secondary/5 text-secondary dark:bg-secondary-fixed/15 dark:text-secondary-fixed",
            iconColor === "warning" && "bg-warning/5 text-warning dark:bg-warning/15 dark:text-warning",
            iconColor === "success" && "bg-success/5 text-success dark:bg-success/15 dark:text-success",
            iconColor === "error" && "bg-error/5 text-error dark:bg-error/15 dark:text-error"
          )}
        >
          <Icon className="w-5 h-5" />
        </div>

        {change !== undefined && (
          <span
            className={cn(
              "text-xs font-bold flex items-center gap-0.5",
              isPositive && "text-success",
              isNegative && "text-error",
              !isPositive && !isNegative && "text-on-surface-variant"
            )}
          >
            {isPositive && <ArrowUpRight className="w-3.5 h-3.5" />}
            {isNegative && <ArrowDownRight className="w-3.5 h-3.5" />}
            {change}%
          </span>
        )}
      </div>

      <p className="text-on-surface-variant dark:text-outline-variant text-xs font-semibold uppercase tracking-wider">{title}</p>
      <h3 className="text-2xl md:text-3xl font-bold text-on-surface mt-1.5 tracking-tight">
        {value}
      </h3>
    </Card>
  );
}
