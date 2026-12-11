import * as React from "react";
import { useNavigate } from "react-router-dom";
import { MousePointerClick, Users, Percent, Globe } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { MetricCard } from "@/components/MetricCard";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { ClicksOverTimeChart } from "@/components/charts/ClicksOverTimeChart";
import { DeviceBreakdownChart } from "@/components/charts/DeviceBreakdownChart";
import { GeographyChart } from "@/components/charts/GeographyChart";
import { TopReferrersChart } from "@/components/charts/TopReferrersChart";
import DashboardSkeleton from "@/components/LoadingSkeleton";
import { api, AuthError, getShortDisplay } from "@/lib/api";
import type { Link, AnalyticsSummary } from "@/types";
import { toast } from "sonner";

export default function AnalyticsPage() {
  const navigate = useNavigate();

  const [loading, setLoading] = React.useState(true);
  const [timeframe, setTimeframe] = React.useState<7 | 30 | 90>(30);
  const [selectedLinkId, setSelectedLinkId] = React.useState<string>("all");
  const [links, setLinks] = React.useState<Link[]>([]);
  const [analytics, setAnalytics] = React.useState<AnalyticsSummary | null>(null);

  const fetchAnalytics = React.useCallback(async () => {
    setLoading(true);
    try {
      const [linksPage, summary] = await Promise.all([
        api.getLinks(0, 100),
        selectedLinkId === "all"
          ? api.getWorkspaceAnalytics(`${timeframe}d`)
          : api.getLinkAnalytics(selectedLinkId, `${timeframe}d`),
      ]);
      setLinks(linksPage.content || []);
      setAnalytics(summary);
    } catch (err: any) {
      if (err instanceof AuthError) {
        navigate("/login");
      } else {
        toast.error(err.message || "Failed to load analytics.");
      }
    } finally {
      setLoading(false);
    }
  }, [timeframe, selectedLinkId, navigate]);

  React.useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return (
    <DashboardLayout>
      {loading || !analytics ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl md:text-2xl font-extrabold text-on-surface">Analytics</h2>
              <p className="text-xs md:text-sm text-on-surface-variant font-medium mt-0.5">
                Inspect click velocity, devices, geography, and referrers across your workspace or a specific link.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedLinkId}
                onChange={(e) => setSelectedLinkId(e.target.value)}
                className="px-3 py-2 bg-surface-container-low dark:bg-surface-subtle border border-outline-variant rounded-lg text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">All Workspace Links</option>
                {links.map((l) => (
                  <option key={l.id} value={l.id}>
                    {getShortDisplay(l.shortCode, l.customDomainName)} — {l.title}
                  </option>
                ))}
              </select>

              <div className="bg-surface-container-low dark:bg-surface-container/30 border border-outline-variant/30 rounded-lg p-1 flex gap-1">
                {([7, 30, 90] as const).map((days) => (
                  <button
                    key={days}
                    onClick={() => setTimeframe(days)}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                      timeframe === days
                        ? "bg-white dark:bg-surface-container-lowest text-primary dark:text-primary-fixed-dim shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {days} Days
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <MetricCard
              title="Total Clicks"
              value={analytics.totalClicks.toLocaleString()}
              icon={MousePointerClick}
              iconColor="primary"
            />
            <MetricCard
              title="Unique Visitors"
              value={analytics.uniqueVisitors.toLocaleString()}
              icon={Users}
              iconColor="secondary"
            />
            <MetricCard
              title="Unique / Total Ratio"
              value={`${analytics.clickThroughRate}%`}
              icon={Percent}
              iconColor="warning"
            />
            <MetricCard
              title="Top Country"
              value={analytics.topCountry || "None"}
              icon={Globe}
              iconColor="success"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-8">
              <CardHeader className="bg-transparent border-none">
                <CardTitle>Clicks Over Time</CardTitle>
                <CardDescription>Daily click activity over the last {timeframe} days.</CardDescription>
              </CardHeader>
              <CardContent>
                <ClicksOverTimeChart data={analytics.clicksOverTime} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-4 flex flex-col justify-between">
              <CardHeader className="bg-transparent border-none">
                <CardTitle>Device Breakdown</CardTitle>
                <CardDescription>Traffic split by device type.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-center">
                <DeviceBreakdownChart data={analytics.deviceBreakdown} />
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-6">
              <CardHeader className="bg-transparent border-none">
                <CardTitle>Top Countries</CardTitle>
                <CardDescription>Geographic distribution of clicks.</CardDescription>
              </CardHeader>
              <CardContent>
                <GeographyChart data={analytics.countriesBreakdown} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader className="bg-transparent border-none">
                <CardTitle>Top Referrers</CardTitle>
                <CardDescription>Incoming traffic channels.</CardDescription>
              </CardHeader>
              <CardContent>
                <TopReferrersChart data={analytics.topReferrers} />
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
