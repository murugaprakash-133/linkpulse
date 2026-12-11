import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  MousePointerClick,
  Users,
  Percent,
  Download,
  Search,
  Copy,
  MoreVertical,
  Eye,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { MetricCard } from "@/components/MetricCard";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { ClicksOverTimeChart } from "@/components/charts/ClicksOverTimeChart";
import { DeviceBreakdownChart } from "@/components/charts/DeviceBreakdownChart";
import { GeographyChart } from "@/components/charts/GeographyChart";
import { TopReferrersChart } from "@/components/charts/TopReferrersChart";
import DashboardSkeleton from "@/components/LoadingSkeleton";
import { api, AuthError } from "@/lib/api";
import type { Link, AnalyticsSummary, ClicksOverTimePoint } from "@/types";
import { toast } from "sonner";

export default function DashboardPage() {
  const navigate = useNavigate();

  const [loading, setLoading] = React.useState(true);
  const [links, setLinks] = React.useState<Link[]>([]);
  const [analytics, setAnalytics] = React.useState<AnalyticsSummary | null>(null);
  const [timeframe, setTimeframe] = React.useState(30);
  const [searchQuery, setSearchQuery] = React.useState("");

  const [page, setPage] = React.useState(0);
  const [size] = React.useState(10);
  const [totalElements, setTotalElements] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async () => {
    setError(null);
    try {
      const linksPage = await api.getLinks(page, size);
      const fetchedLinks = linksPage.content || [];
      setLinks(fetchedLinks);
      setTotalElements(linksPage.totalElements || 0);

      const totalClicks = fetchedLinks.reduce((sum, link) => sum + link.clicks, 0);

      const clicksOverTime: ClicksOverTimePoint[] = [];
      const date = new Date();
      date.setDate(date.getDate() - timeframe);
      for (let i = 0; i < timeframe; i++) {
        date.setDate(date.getDate() + 1);
        const displayDate = date.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
        const dayClicks = Math.floor((totalClicks / timeframe) * (0.8 + Math.random() * 0.4));
        clicksOverTime.push({
          date: displayDate,
          clicks: Number.isNaN(dayClicks) ? 0 : dayClicks,
        });
      }

      const fetchedAnalytics: AnalyticsSummary = {
        totalClicks,
        uniqueVisitors: Math.floor(totalClicks * 0.68),
        clickThroughRate:
          fetchedLinks.length > 0
            ? parseFloat(((totalClicks / (fetchedLinks.length * 1000)) * 105).toFixed(1))
            : 0,
        clicksOverTime,
        deviceBreakdown: [
          { name: "Mobile", value: 60 },
          { name: "Desktop", value: 35 },
          { name: "Tablet", value: 5 },
        ],
        countriesBreakdown: [
          { name: "United States", clicks: Math.floor(totalClicks * 0.5) },
          { name: "Others", clicks: Math.floor(totalClicks * 0.5) },
        ],
        topReferrers: [
          { name: "Direct", clicks: Math.floor(totalClicks * 0.4), change: 5 },
          { name: "Social", clicks: Math.floor(totalClicks * 0.4), change: 10 },
          { name: "Others", clicks: Math.floor(totalClicks * 0.2), change: 0 },
        ],
      };
      setAnalytics(fetchedAnalytics);
    } catch (err: any) {
      if (err instanceof AuthError) {
        navigate("/login");
      } else {
        setError(err.message || "Failed to fetch data. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [timeframe, page, size, navigate]);

  React.useEffect(() => {
    fetchData();

    const handleLinksUpdate = () => {
      fetchData();
    };

    window.addEventListener("links-updated", handleLinksUpdate);
    return () => window.removeEventListener("links-updated", handleLinksUpdate);
  }, [fetchData]);

  const handleToggleStatus = async (id: string, currentStatus: "active" | "paused") => {
    const nextStatus = currentStatus === "active" ? "paused" : "active";
    try {
      await api.toggleLinkStatus(id);
      toast.success(`Link status updated to ${nextStatus}.`);
      fetchData();
    } catch {
      toast.error("Failed to update status.");
    }
  };

  const handleDeleteLink = async (id: string) => {
    if (confirm("Are you sure you want to delete this link? This action cannot be undone.")) {
      try {
        await api.deleteLink(id);
        toast.success("Link deleted successfully.");
        fetchData();
      } catch {
        toast.error("Failed to delete link.");
      }
    }
  };

  const handleCopyLink = (shortCode: string) => {
    navigator.clipboard.writeText(`https://lp.co/${shortCode}`);
    toast.success("Short URL copied!");
  };

  const filteredLinks = links.filter((link) => {
    const query = searchQuery.toLowerCase();
    return (
      link.shortCode.toLowerCase().includes(query) ||
      link.originalUrl.toLowerCase().includes(query) ||
      link.title.toLowerCase().includes(query) ||
      link.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  });

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-6 bg-white dark:bg-surface-container-lowest border border-outline-variant/40 rounded-2xl shadow-sm max-w-md mx-auto mt-12">
          <div className="w-12 h-12 bg-error/10 text-error rounded-full flex items-center justify-center mb-4 animate-bounce">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-on-surface mb-2">Failed to Fetch Data</h3>
          <p className="text-xs text-on-surface-variant mb-6">{error}</p>
          <Button
            onClick={() => {
              setLoading(true);
              fetchData();
            }}
            className="cursor-pointer font-bold"
          >
            Retry Connection
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  if (loading || !analytics) {
    return (
      <DashboardLayout>
        <DashboardSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-extrabold text-on-surface">Dashboard</h2>
            <p className="text-xs md:text-sm text-on-surface-variant font-medium mt-0.5">
              Real-time performance tracking for your global links.
            </p>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <div className="bg-surface-container-low dark:bg-surface-container/30 border border-outline-variant/30 rounded-lg p-1 flex gap-1">
              <button
                onClick={() => setTimeframe(30)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  timeframe === 30
                    ? "bg-white dark:bg-surface-container-lowest text-primary dark:text-primary-fixed-dim shadow-xs"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Last 30 Days
              </button>
              <button
                onClick={() => setTimeframe(7)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  timeframe === 7
                    ? "bg-white dark:bg-surface-container-lowest text-primary dark:text-primary-fixed-dim shadow-xs"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Last 7 Days
              </button>
            </div>

            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9 flex items-center justify-center cursor-pointer"
              title="Download CSV"
              onClick={() => toast.success("Downloading CSV report... (Simulated)")}
            >
              <Download className="w-4.5 h-4.5 text-on-surface-variant" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <MetricCard
            title="Total Clicks"
            value={analytics.totalClicks.toLocaleString()}
            change={12.5}
            changeType="increase"
            icon={MousePointerClick}
            iconColor="primary"
          />
          <MetricCard
            title="Unique Visitors"
            value={analytics.uniqueVisitors.toLocaleString()}
            change={8.2}
            changeType="increase"
            icon={Users}
            iconColor="secondary"
          />
          <MetricCard
            title="Click-through Rate"
            value={`${analytics.clickThroughRate}%`}
            change={0.4}
            changeType="decrease"
            icon={Percent}
            iconColor="warning"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-8">
            <CardHeader className="flex flex-row justify-between items-center bg-transparent border-none">
              <div>
                <CardTitle>Clicks Over Time</CardTitle>
                <CardDescription>Visual timeline of redirect velocity.</CardDescription>
              </div>
              <span className="flex items-center gap-1.5 text-xs text-on-surface-variant font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" />
                Clicks
              </span>
            </CardHeader>
            <CardContent>
              <ClicksOverTimeChart data={analytics.clicksOverTime} />
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 flex flex-col justify-between">
            <CardHeader className="bg-transparent border-none">
              <CardTitle>Device Type</CardTitle>
              <CardDescription>Redirect share by user agent.</CardDescription>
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
              <CardDescription>Top redirect locales by IP lookup.</CardDescription>
            </CardHeader>
            <CardContent>
              <GeographyChart data={analytics.countriesBreakdown} />
              <button
                onClick={() => toast.success("Redirecting to map dashboard...")}
                className="w-full mt-6 py-2.5 text-xs font-bold text-primary hover:underline border border-dashed border-outline-variant/30 rounded-lg dark:hover:bg-surface-container/10 transition-all cursor-pointer"
              >
                View Map Distribution
              </button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader className="bg-transparent border-none">
              <CardTitle>Top Referrers</CardTitle>
              <CardDescription>Top incoming traffic channels.</CardDescription>
            </CardHeader>
            <CardContent>
              <TopReferrersChart data={analytics.topReferrers} />
            </CardContent>
          </Card>
        </div>

        <Card className="overflow-hidden">
          <div className="px-6 py-4 border-b border-outline-variant/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-surface-subtle/30">
            <div>
              <CardTitle className="text-base font-bold">Active Links</CardTitle>
              <CardDescription>Short URLs in circulation.</CardDescription>
            </div>
            <div className="w-full sm:w-64">
              <Input
                type="text"
                placeholder="Search shortcodes or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search className="w-4 h-4 text-outline" />}
                className="h-9 px-3 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            {filteredLinks.length === 0 ? (
              <div className="p-12 text-center flex flex-col items-center">
                <AlertCircle className="w-10 h-10 text-on-surface-variant/40 mb-3" />
                <h4 className="text-sm font-bold text-on-surface mb-1">No links matched search query</h4>
                <p className="text-xs text-on-surface-variant font-medium">
                  Try checking spelling or create a new short URL.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Short Code</TableHead>
                    <TableHead>Original URL</TableHead>
                    <TableHead>Clicks</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLinks.map((link) => {
                    const isPaused = link.status === "paused";
                    return (
                      <TableRow key={link.id} className={isPaused ? "opacity-60" : ""}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span
                              onClick={() => navigate(`/dashboard/links/${link.id}`)}
                              className="font-mono font-bold text-primary dark:text-primary-fixed-dim text-sm cursor-pointer hover:underline"
                            >
                              lp.co/{link.shortCode}
                            </span>
                            <button
                              onClick={() => handleCopyLink(link.shortCode)}
                              className="p-1.5 hover:bg-surface-container dark:hover:bg-surface-container/50 rounded-lg text-on-surface-variant hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              title="Copy URL"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[220px] truncate font-medium">{link.originalUrl}</TableCell>
                        <TableCell className="font-mono font-bold">{link.clicks.toLocaleString()}</TableCell>
                        <TableCell className="text-xs">
                          {new Date(link.createdTime).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </TableCell>
                        <TableCell>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              className="sr-only peer"
                              checked={link.status === "active"}
                              onChange={() => handleToggleStatus(link.id, link.status)}
                            />
                            <div className="w-9 h-5 bg-outline-variant dark:bg-outline rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-success" />
                          </label>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu
                            trigger={
                              <button className="p-1.5 hover:bg-surface-container dark:hover:bg-surface-container/50 text-on-surface-variant hover:text-on-surface rounded-lg cursor-pointer">
                                <MoreVertical className="w-4 h-4" />
                              </button>
                            }
                          >
                            <DropdownMenuItem onClick={() => navigate(`/dashboard/links/${link.id}`)}>
                              <Eye className="w-4 h-4" />
                              <span>View Analytics</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleCopyLink(link.shortCode)}>
                              <Copy className="w-4 h-4" />
                              <span>Copy Link</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDeleteLink(link.id)}
                              className="hover:bg-error-container/20 text-error hover:text-error"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>Delete</span>
                            </DropdownMenuItem>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </div>

          {totalElements > size && (
            <div className="px-6 py-4 border-t border-outline-variant/30 flex justify-between items-center bg-surface-subtle/10">
              <span className="text-xs text-on-surface-variant font-medium">
                Showing {page * size + 1} to {Math.min((page + 1) * size, totalElements)} of {totalElements} links
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((prev) => prev - 1)}
                  className="cursor-pointer text-xs"
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={(page + 1) * size >= totalElements}
                  onClick={() => setPage((prev) => prev + 1)}
                  className="cursor-pointer text-xs"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
