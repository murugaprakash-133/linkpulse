import { Card } from "@/components/ui/card";

export function MetricCardSkeleton() {
  return (
    <Card className="p-6 animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="w-10 h-10 bg-surface-container-high dark:bg-surface-container rounded-lg" />
        <div className="w-12 h-4 bg-surface-container-high dark:bg-surface-container rounded" />
      </div>
      <div className="w-24 h-3 bg-surface-container-high dark:bg-surface-container rounded mb-2" />
      <div className="w-32 h-8 bg-surface-container-high dark:bg-surface-container rounded" />
    </Card>
  );
}

export function ChartSkeleton() {
  return (
    <Card className="p-6 animate-pulse h-[380px]">
      <div className="flex justify-between items-center mb-6">
        <div className="w-36 h-5 bg-surface-container-high dark:bg-surface-container rounded" />
        <div className="w-24 h-4 bg-surface-container-high dark:bg-surface-container rounded" />
      </div>
      <div className="w-full h-[280px] bg-surface-container-high/40 dark:bg-surface-container/10 rounded-lg flex items-end justify-between p-4 gap-2">
        <div className="w-full bg-surface-container-high/60 dark:bg-surface-container/20 rounded-t-sm h-[30%]" />
        <div className="w-full bg-surface-container-high/60 dark:bg-surface-container/20 rounded-t-sm h-[55%]" />
        <div className="w-full bg-surface-container-high/60 dark:bg-surface-container/20 rounded-t-sm h-[40%]" />
        <div className="w-full bg-surface-container-high/60 dark:bg-surface-container/20 rounded-t-sm h-[75%]" />
        <div className="w-full bg-surface-container-high/60 dark:bg-surface-container/20 rounded-t-sm h-[50%]" />
        <div className="w-full bg-surface-container-high/60 dark:bg-surface-container/20 rounded-t-sm h-[90%]" />
        <div className="w-full bg-surface-container-high/60 dark:bg-surface-container/20 rounded-t-sm h-[60%]" />
      </div>
    </Card>
  );
}

export function TableSkeleton() {
  return (
    <Card className="animate-pulse overflow-hidden">
      <div className="px-6 py-4 border-b border-outline-variant/30 flex justify-between items-center bg-surface-subtle/30">
        <div className="w-28 h-5 bg-surface-container-high dark:bg-surface-container rounded" />
        <div className="w-48 h-8 bg-surface-container-high dark:bg-surface-container rounded-lg" />
      </div>
      <div className="p-6 space-y-4">
        <div className="flex gap-4 border-b border-outline-variant/20 pb-4">
          <div className="w-1/4 h-4 bg-surface-container-high dark:bg-surface-container rounded" />
          <div className="w-1/2 h-4 bg-surface-container-high dark:bg-surface-container rounded" />
          <div className="w-1/8 h-4 bg-surface-container-high dark:bg-surface-container rounded" />
          <div className="w-1/8 h-4 bg-surface-container-high dark:bg-surface-container rounded" />
        </div>
        {[1, 2, 3].map((row) => (
          <div key={row} className="flex gap-4 items-center py-2 border-b border-outline-variant/10">
            <div className="w-1/4 h-5 bg-surface-container-high dark:bg-surface-container rounded" />
            <div className="w-1/2 h-4 bg-surface-container-high dark:bg-surface-container rounded" />
            <div className="w-1/8 h-5 bg-surface-container-high dark:bg-surface-container rounded" />
            <div className="w-1/8 h-8 bg-surface-container-high dark:bg-surface-container rounded-full" />
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div className="space-y-2">
          <div className="w-48 h-8 bg-surface-container-high dark:bg-surface-container rounded" />
          <div className="w-80 h-4 bg-surface-container-high dark:bg-surface-container rounded" />
        </div>
        <div className="w-36 h-10 bg-surface-container-high dark:bg-surface-container rounded-lg" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCardSkeleton />
        <MetricCardSkeleton />
        <MetricCardSkeleton />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <ChartSkeleton />
        </div>
        <div className="lg:col-span-4">
          <Card className="p-6 animate-pulse h-[380px] flex flex-col justify-between">
            <div className="w-28 h-5 bg-surface-container-high dark:bg-surface-container rounded mb-6" />
            <div className="w-36 h-36 rounded-full border-[12px] border-surface-container-high dark:border-surface-container mx-auto flex items-center justify-center" />
            <div className="grid grid-cols-3 gap-2 mt-6">
              <div className="h-8 bg-surface-container-high dark:bg-surface-container rounded" />
              <div className="h-8 bg-surface-container-high dark:bg-surface-container rounded" />
              <div className="h-8 bg-surface-container-high dark:bg-surface-container rounded" />
            </div>
          </Card>
        </div>
      </div>

      <TableSkeleton />
    </div>
  );
}
