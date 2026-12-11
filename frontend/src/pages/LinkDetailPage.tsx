import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MousePointerClick,
  Users,
  Percent,
  Calendar,
  Tag,
  Save,
  ChevronRight,
  Loader2,
  Trash2,
  Copy,
  Download,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { MetricCard } from "@/components/MetricCard";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ClicksOverTimeChart } from "@/components/charts/ClicksOverTimeChart";
import { DeviceBreakdownChart } from "@/components/charts/DeviceBreakdownChart";
import { GeographyChart } from "@/components/charts/GeographyChart";
import { TopReferrersChart } from "@/components/charts/TopReferrersChart";
import DashboardSkeleton from "@/components/LoadingSkeleton";
import { api, getShortDisplay, getShortUrl } from "@/lib/api";
import type { Link as LinkType, AnalyticsSummary } from "@/types";
import { toast } from "sonner";

export default function LinkDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [loading, setLoading] = React.useState(true);
  const [link, setLink] = React.useState<LinkType | null>(null);
  const [analytics, setAnalytics] = React.useState<AnalyticsSummary | null>(null);
  const [timeframe, setTimeframe] = React.useState(30);

  const [destUrl, setDestUrl] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [expirationDate, setExpirationDate] = React.useState("");
  const [tags, setTags] = React.useState("");
  const [passwordProtected, setPasswordProtected] = React.useState(false);
  const [newPassword, setNewPassword] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const qrRef = React.useRef<HTMLDivElement>(null);

  const fetchLinkData = React.useCallback(async () => {
    if (!id) return;
    try {
      const data = await api.getLinkAnalytics(id, `${timeframe}d`);
      setLink(data.link);
      setAnalytics(data);

      setDestUrl(data.link.originalUrl);
      setTitle(data.link.title);
      setExpirationDate(data.link.expirationDate || "");
      setTags(data.link.tags.join(", "));
      setPasswordProtected(data.link.passwordProtected);
      setNewPassword("");
    } catch {
      toast.error("Link not found.");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  }, [id, timeframe, navigate]);

  React.useEffect(() => {
    fetchLinkData();
  }, [fetchLinkData]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !destUrl || !title) {
      toast.error("Please fill in destination URL and Title.");
      return;
    }

    setSaving(true);
    try {
      const tagsArray = tags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      await api.updateLink(id, {
        originalUrl: destUrl,
        title,
        expirationDate: expirationDate || undefined,
        tags: tagsArray,
        passwordProtected,
        password: passwordProtected && newPassword ? newPassword : undefined,
      });

      toast.success("Link settings saved!");
      fetchLinkData();
      window.dispatchEvent(new Event("links-updated"));
    } catch (err: any) {
      toast.error(err.message || "Failed to update link details.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (confirm("Are you sure you want to delete this link? This will wipe out all tracking analytics.")) {
      try {
        await api.deleteLink(id);
        toast.success("Link and tracking history deleted.");
        window.dispatchEvent(new Event("links-updated"));
        navigate("/dashboard");
      } catch {
        toast.error("Failed to delete link.");
      }
    }
  };

  if (loading || !link || !analytics) {
    return (
      <DashboardLayout>
        <DashboardSkeleton />
      </DashboardLayout>
    );
  }

  const fullShortUrl = getShortUrl(link.shortCode, link.customDomainName);
  const shortDisplay = getShortDisplay(link.shortCode, link.customDomainName);

  const handleDownloadQr = () => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${link.shortCode}-qr.png`;
    a.click();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <nav className="flex items-center gap-2 text-xs text-on-surface-variant dark:text-outline-variant font-semibold mb-2">
              <span className="hover:text-primary cursor-pointer" onClick={() => navigate("/dashboard")}>
                Dashboard
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="hover:text-primary cursor-pointer" onClick={() => navigate("/dashboard/links")}>
                Links
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-primary dark:text-primary-fixed-dim">{link.shortCode}</span>
            </nav>
            <h1 className="text-xl md:text-2xl font-extrabold text-on-surface truncate max-w-xl">{link.title}</h1>
            <div className="flex items-center gap-2 mt-1">
              <a
                href={fullShortUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-mono font-bold text-primary dark:text-primary-fixed-dim hover:underline"
              >
                {fullShortUrl}
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(fullShortUrl);
                  toast.success("Short URL copied!");
                }}
                className="p-1 text-on-surface-variant hover:text-primary cursor-pointer"
                title="Copy URL"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            onClick={() => navigate("/dashboard/links")}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-outline-variant/50 hover:bg-surface-container-low dark:hover:bg-surface-container/20 rounded-lg text-xs font-semibold cursor-pointer text-on-surface-variant hover:text-on-surface transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Links</span>
          </button>
        </div>

        <div className="flex justify-end bg-transparent">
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
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
            iconColor="success"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-8">
            <CardHeader className="bg-transparent border-none">
              <CardTitle>Clicks Over Time</CardTitle>
              <CardDescription>Redirect velocity specific to this short URL.</CardDescription>
            </CardHeader>
            <CardContent>
              <ClicksOverTimeChart data={analytics.clicksOverTime} />
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 flex flex-col justify-between">
            <CardHeader className="bg-transparent border-none">
              <CardTitle>Device Breakdown</CardTitle>
              <CardDescription>User-agent distribution.</CardDescription>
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
              <CardDescription>Demographic click mapping.</CardDescription>
            </CardHeader>
            <CardContent>
              <GeographyChart data={analytics.countriesBreakdown} />
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader className="bg-transparent border-none">
              <CardTitle>Traffic Referrers</CardTitle>
              <CardDescription>Incoming channels for this link.</CardDescription>
            </CardHeader>
            <CardContent>
              <TopReferrersChart data={analytics.topReferrers} />
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8">
            <Card>
              <CardHeader className="bg-surface-subtle/30">
                <CardTitle>Link Configuration</CardTitle>
                <CardDescription>Modify the details and redirect destination.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-on-surface-variant font-medium">Link Title</label>
                      <Input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-on-surface-variant font-medium">
                        Short URL (Readonly)
                      </label>
                      <Input
                        type="text"
                        readOnly
                        disabled
                        value={shortDisplay}
                        className="font-mono bg-surface-container/30 text-outline border-outline-variant/30 cursor-not-allowed select-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-on-surface-variant font-medium">Destination URL</label>
                    <Input type="url" required value={destUrl} onChange={(e) => setDestUrl(e.target.value)} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-on-surface-variant font-medium">Expiration Date</label>
                      <Input
                        type="date"
                        value={expirationDate}
                        onChange={(e) => setExpirationDate(e.target.value)}
                        icon={<Calendar className="w-4 h-4" />}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-on-surface-variant font-medium">
                        Tags (comma separated)
                      </label>
                      <Input
                        type="text"
                        value={tags}
                        onChange={(e) => setTags(e.target.value)}
                        icon={<Tag className="w-4 h-4" />}
                      />
                    </div>
                  </div>

                  <div className="pt-2 space-y-3">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-on-surface cursor-pointer">
                      <input
                        type="checkbox"
                        checked={passwordProtected}
                        onChange={(e) => setPasswordProtected(e.target.checked)}
                        className="rounded border-outline-variant"
                      />
                      <span>Require password to access destination</span>
                    </label>

                    {passwordProtected && (
                      <Input
                        type="password"
                        placeholder={link.passwordProtected ? "Leave blank to keep existing password" : "Enter access password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    )}
                  </div>

                  <div className="flex justify-between items-center pt-4 border-t border-outline-variant/30 mt-6">
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-error/10 hover:bg-error/25 text-error rounded-lg text-xs font-bold cursor-pointer transition-all duration-200"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete Link</span>
                    </button>

                    <Button type="submit" variant="secondary" disabled={saving} className="flex gap-2 px-6 cursor-pointer">
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>{saving ? "Saving..." : "Save Settings"}</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4">
            <Card>
              <CardHeader className="bg-surface-subtle/30">
                <CardTitle>QR Code</CardTitle>
                <CardDescription>Scan or download for print &amp; sharing.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 flex flex-col items-center gap-4">
                <div ref={qrRef} className="p-4 bg-white rounded-xl border border-outline-variant/40">
                  <QRCodeCanvas value={fullShortUrl} size={160} />
                </div>
                <Button variant="outline" onClick={handleDownloadQr} className="w-full flex items-center gap-2 cursor-pointer">
                  <Download className="w-4 h-4" />
                  <span>Download QR PNG</span>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
