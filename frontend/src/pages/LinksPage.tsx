import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Download,
  Search,
  Copy,
  MoreVertical,
  Eye,
  Trash2,
  AlertCircle,
  ExternalLink,
  Lock,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { CreateLinkModal } from "@/components/CreateLinkModal";
import { Card, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { TableSkeleton } from "@/components/LoadingSkeleton";
import { api, AuthError, getShortDisplay, getShortUrl } from "@/lib/api";
import type { Link } from "@/types";
import { toast } from "sonner";

export default function LinksPage() {
  const navigate = useNavigate();

  const [loading, setLoading] = React.useState(true);
  const [links, setLinks] = React.useState<Link[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "active" | "paused">("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);

  const [page, setPage] = React.useState(0);
  const [size] = React.useState(15);
  const [totalElements, setTotalElements] = React.useState(0);

  const fetchLinks = React.useCallback(async () => {
    try {
      const linksPage = await api.getLinks(page, size);
      setLinks(linksPage.content || []);
      setTotalElements(linksPage.totalElements || 0);
    } catch (err: any) {
      if (err instanceof AuthError) {
        navigate("/login");
      } else {
        toast.error(err.message || "Failed to load links.");
      }
    } finally {
      setLoading(false);
    }
  }, [page, size, navigate]);

  React.useEffect(() => {
    fetchLinks();
    const handleLinksUpdate = () => fetchLinks();
    window.addEventListener("links-updated", handleLinksUpdate);
    return () => window.removeEventListener("links-updated", handleLinksUpdate);
  }, [fetchLinks]);

  const handleToggleStatus = async (id: string, currentStatus: "active" | "paused") => {
    const nextStatus = currentStatus === "active" ? "paused" : "active";
    try {
      await api.toggleLinkStatus(id);
      toast.success(`Link status updated to ${nextStatus}.`);
      fetchLinks();
    } catch {
      toast.error("Failed to update status.");
    }
  };

  const handleDeleteLink = async (id: string) => {
    if (confirm("Are you sure you want to delete this link? This action cannot be undone.")) {
      try {
        await api.deleteLink(id);
        toast.success("Link deleted successfully.");
        fetchLinks();
      } catch {
        toast.error("Failed to delete link.");
      }
    }
  };

  const handleCopyLink = (link: Link) => {
    navigator.clipboard.writeText(getShortUrl(link.shortCode, link.customDomainName));
    toast.success("Short URL copied!");
  };

  const handleExportCsv = async () => {
    try {
      await api.exportLinksCsv();
      toast.success("Links exported as CSV.");
    } catch (err: any) {
      toast.error(err.message || "Failed to export CSV.");
    }
  };

  const filteredLinks = links.filter((link) => {
    if (statusFilter !== "all" && link.status !== statusFilter) {
      return false;
    }
    const query = searchQuery.toLowerCase();
    return (
      link.shortCode.toLowerCase().includes(query) ||
      link.originalUrl.toLowerCase().includes(query) ||
      link.title.toLowerCase().includes(query) ||
      link.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  });

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-extrabold text-on-surface">Links</h2>
            <p className="text-xs md:text-sm text-on-surface-variant font-medium mt-0.5">
              Create, filter, pause, and manage all shortened URLs in your workspace.
            </p>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-2 cursor-pointer"
              onClick={handleExportCsv}
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </Button>
            <Button
              variant="brand"
              size="sm"
              className="flex items-center gap-2 cursor-pointer font-bold"
              onClick={() => setIsCreateModalOpen(true)}
            >
              <Plus className="w-4 h-4" />
              <span>Create Link</span>
            </Button>
          </div>
        </div>

        {loading ? (
          <TableSkeleton />
        ) : (
          <Card className="overflow-hidden">
            <div className="px-6 py-4 border-b border-outline-variant/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-surface-subtle/30">
              <div className="flex items-center gap-3">
                <div>
                  <CardTitle className="text-base font-bold">All Links ({totalElements})</CardTitle>
                  <CardDescription>Click any shortcode to inspect its analytics &amp; QR code.</CardDescription>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
                <div className="bg-surface-container-low dark:bg-surface-container/30 border border-outline-variant/30 rounded-lg p-1 flex gap-1">
                  {(["all", "active", "paused"] as const).map((status) => (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={`px-3 py-1 rounded-md text-xs font-bold capitalize transition-all cursor-pointer ${
                        statusFilter === status
                          ? "bg-white dark:bg-surface-container-lowest text-primary dark:text-primary-fixed-dim shadow-xs"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                <div className="w-full sm:w-64">
                  <Input
                    type="text"
                    placeholder="Search title, code, or tag..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    icon={<Search className="w-4 h-4 text-outline" />}
                    className="h-9 px-3 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              {filteredLinks.length === 0 ? (
                <div className="p-12 text-center flex flex-col items-center">
                  <AlertCircle className="w-10 h-10 text-on-surface-variant/40 mb-3" />
                  <h4 className="text-sm font-bold text-on-surface mb-1">No links found</h4>
                  <p className="text-xs text-on-surface-variant font-medium mb-4">
                    Create a short URL or adjust your filters.
                  </p>
                  <Button variant="brand" size="sm" onClick={() => setIsCreateModalOpen(true)} className="cursor-pointer">
                    Create Link
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Short URL</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Destination</TableHead>
                      <TableHead>Clicks</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLinks.map((link) => {
                      const isPaused = link.status === "paused";
                      const display = getShortDisplay(link.shortCode, link.customDomainName);
                      const fullUrl = getShortUrl(link.shortCode, link.customDomainName);
                      return (
                        <TableRow key={link.id} className={isPaused ? "opacity-60" : ""}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span
                                onClick={() => navigate(`/dashboard/links/${link.id}`)}
                                className="font-mono font-bold text-primary dark:text-primary-fixed-dim text-sm cursor-pointer hover:underline"
                              >
                                {display}
                              </span>
                              {link.passwordProtected && (
                                <span title="Password protected">
                                  <Lock className="w-3.5 h-3.5 text-warning" />
                                </span>
                              )}
                              <button
                                onClick={() => handleCopyLink(link)}
                                className="p-1.5 hover:bg-surface-container dark:hover:bg-surface-container/50 rounded-lg text-on-surface-variant hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                title="Copy URL"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={fullUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1.5 hover:bg-surface-container dark:hover:bg-surface-container/50 rounded-lg text-on-surface-variant hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Open Short URL"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </TableCell>
                          <TableCell className="max-w-[160px] truncate font-semibold text-on-surface">
                            {link.title}
                          </TableCell>
                          <TableCell className="max-w-[220px] truncate font-medium">{link.originalUrl}</TableCell>
                          <TableCell className="font-mono font-bold">{link.clicks.toLocaleString()}</TableCell>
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
                                <span>Analytics &amp; Edit</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleCopyLink(link)}>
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
        )}
      </div>

      <CreateLinkModal open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen} />
    </DashboardLayout>
  );
}
