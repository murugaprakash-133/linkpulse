import * as React from "react";
import {
  Link2,
  Tag,
  Calendar,
  Lock,
  Activity,
  Globe,
  Copy,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Download,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, getDefaultShortHost, getShortDisplay, getShortUrl } from "@/lib/api";
import type { CustomDomain } from "@/types";
import { toast } from "sonner";

interface CreateLinkModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateLinkModal({ open, onOpenChange }: CreateLinkModalProps) {
  const defaultHost = getDefaultShortHost();
  const [destUrl, setDestUrl] = React.useState("");
  const [domain, setDomain] = React.useState(defaultHost);
  const [alias, setAlias] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [expirationDate, setExpirationDate] = React.useState("");
  const [tags, setTags] = React.useState("");
  const [clickTracking, setClickTracking] = React.useState(true);
  const [passwordProtect, setPasswordProtect] = React.useState(false);
  const [password, setPassword] = React.useState("");

  const [loading, setLoading] = React.useState(false);
  const [createdUrl, setCreatedUrl] = React.useState<string | null>(null);
  const [createdDisplay, setCreatedDisplay] = React.useState<string | null>(null);
  const [domains, setDomains] = React.useState<CustomDomain[]>([]);
  const qrContainerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (open) {
      setDestUrl("");
      setDomain(defaultHost);
      setAlias("");
      setTitle("");
      setExpirationDate("");
      setTags("");
      setClickTracking(true);
      setPasswordProtect(false);
      setPassword("");
      setCreatedUrl(null);
      setCreatedDisplay(null);

      api
        .getDomains()
        .then((data) => setDomains(data || []))
        .catch(() => toast.error("Failed to load custom domains"));
    }
  }, [open, defaultHost]);

  const handleRandomAlias = () => {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let randAlias = "";
    for (let i = 0; i < 7; i++) {
      randAlias += chars[Math.floor(Math.random() * chars.length)];
    }
    setAlias(randAlias);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destUrl) {
      toast.error("Please provide a destination URL");
      return;
    }
    if (passwordProtect && !password.trim()) {
      toast.error("Please enter an access password");
      return;
    }

    setLoading(true);
    try {
      const tagsArray = tags
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      const selectedDomainObj = domains.find((d) => d.domainName === domain);
      const customDomainId = selectedDomainObj ? selectedDomainObj.id : null;

      const newLink = await api.createLink({
        shortCode: alias.trim() || undefined,
        originalUrl: destUrl,
        title: title.trim() || undefined,
        tags: tagsArray,
        expirationDate: expirationDate || undefined,
        passwordProtected: passwordProtect,
        password: passwordProtect ? password : undefined,
        customDomainId,
      });

      const fullUrl = getShortUrl(newLink.shortCode, newLink.customDomainName);
      const displayUrl = getShortDisplay(newLink.shortCode, newLink.customDomainName);

      toast.success("Short link generated successfully!");
      setCreatedUrl(fullUrl);
      setCreatedDisplay(displayUrl);
      window.dispatchEvent(new Event("links-updated"));
    } catch (error: any) {
      toast.error(error.message || "Failed to create short link");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (createdUrl) {
      navigator.clipboard.writeText(createdUrl);
      toast.success("Short URL copied to clipboard!");
    }
  };

  const handleDownloadQr = () => {
    const canvas = qrContainerRef.current?.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "linkpulse-qr.png";
    a.click();
  };

  const previewUrl =
    domain === defaultHost
      ? getShortUrl(alias.trim() || "y8x2k9l", null)
      : `https://${domain}/${alias.trim() || "y8x2k9l"}`;

  const verifiedDomains = domains.filter((d) => d.verificationStatus === "Active");

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="max-w-5xl">
      <DialogContent onClose={() => onOpenChange(false)} className="p-6 md:p-8 w-full">
        <DialogHeader>
          <DialogTitle>Shorten URL</DialogTitle>
          <DialogDescription>
            Generate a shortened URL with real-time click analytics and optional password protection.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-4">
          <div className="lg:col-span-7">
            {createdUrl ? (
              <div className="flex flex-col items-center justify-center py-8 text-center h-full">
                <div className="w-16 h-16 bg-success/10 text-success rounded-full flex items-center justify-center mb-6">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold text-on-surface mb-2">Short Link Generated!</h3>
                <p className="text-sm text-on-surface-variant max-w-sm mb-6">
                  Your LinkPulse redirect is live and ready to share.
                </p>

                <div className="w-full flex items-center justify-between p-4 bg-surface-container-low dark:bg-surface-subtle border border-primary/20 rounded-xl mb-6 gap-3">
                  <div className="text-left font-mono font-bold text-primary dark:text-primary-fixed-dim text-base truncate">
                    {createdDisplay}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={handleCopy} className="flex gap-1.5 cursor-pointer">
                      <Copy className="w-4 h-4" />
                      <span>Copy</span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleDownloadQr} className="flex gap-1.5 cursor-pointer">
                      <Download className="w-4 h-4" />
                      <span>QR</span>
                    </Button>
                  </div>
                </div>

                <div ref={qrContainerRef} className="p-3 bg-white rounded-xl border border-outline-variant/40 mb-6">
                  <QRCodeCanvas value={createdUrl} size={136} />
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setCreatedUrl(null)} className="cursor-pointer">
                    Shorten Another
                  </Button>
                  <Button variant="brand" onClick={() => onOpenChange(false)} className="cursor-pointer">
                    Go to Dashboard
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-on-surface flex items-center gap-1.5 uppercase tracking-wide">
                    Destination URL <span className="text-error">*</span>
                  </label>
                  <Input
                    type="url"
                    required
                    placeholder="https://your-long-destination.com/path"
                    value={destUrl}
                    onChange={(e) => setDestUrl(e.target.value)}
                    icon={<Link2 className="h-4 w-4" />}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-on-surface uppercase tracking-wide">
                    Title (optional)
                  </label>
                  <Input
                    type="text"
                    placeholder="Campaign Landing Page"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface flex items-center gap-1.5 uppercase tracking-wide">
                      Domain
                    </label>
                    <select
                      className="w-full px-4 py-2.5 bg-surface-container-low dark:bg-surface-subtle border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm shadow-sm transition-all focus:outline-none text-on-surface"
                      value={domain}
                      onChange={(e) => setDomain(e.target.value)}
                    >
                      <option value={defaultHost}>{defaultHost} (Default)</option>
                      {verifiedDomains.map((dom) => (
                        <option key={dom.id} value={dom.domainName}>
                          {dom.domainName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface flex justify-between items-center uppercase tracking-wide">
                      <span>Custom Alias</span>
                      <button
                        type="button"
                        onClick={handleRandomAlias}
                        className="text-[10px] text-primary dark:text-primary-fixed-dim hover:underline font-semibold cursor-pointer"
                      >
                        Random
                      </button>
                    </label>
                    <Input
                      type="text"
                      placeholder="leave blank to auto-generate"
                      value={alias}
                      onChange={(e) => setAlias(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface uppercase tracking-wide">
                      Expiration Date
                    </label>
                    <Input
                      type="date"
                      value={expirationDate}
                      onChange={(e) => setExpirationDate(e.target.value)}
                      icon={<Calendar className="h-4 w-4" />}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface uppercase tracking-wide">
                      Tags (comma separated)
                    </label>
                    <Input
                      type="text"
                      placeholder="marketing, social, promo"
                      value={tags}
                      onChange={(e) => setTags(e.target.value)}
                      icon={<Tag className="h-4 w-4" />}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-outline-variant/30 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 bg-primary/10 text-primary dark:bg-primary-fixed/20 dark:text-primary-fixed-dim rounded-lg">
                        <Activity className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-on-surface">Click tracking active</p>
                        <p className="text-[10px] text-on-surface-variant font-medium">
                          Logs device, referrer, and anonymized IP analytics on redirect.
                        </p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={clickTracking}
                        onChange={(e) => setClickTracking(e.target.checked)}
                      />
                      <div className="w-9 h-5 bg-outline-variant dark:bg-outline rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary" />
                    </label>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 bg-secondary-container/20 text-secondary dark:text-secondary-fixed rounded-lg">
                          <Lock className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-on-surface">Password protect link</p>
                          <p className="text-[10px] text-on-surface-variant font-medium">
                            Require a password before redirecting visitors.
                          </p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={passwordProtect}
                          onChange={(e) => setPasswordProtect(e.target.checked)}
                        />
                        <div className="w-9 h-5 bg-outline-variant dark:bg-outline rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary" />
                      </label>
                    </div>

                    {passwordProtect && (
                      <div className="animate-in slide-in-from-top-2 duration-150 pl-11">
                        <Input
                          type="password"
                          required
                          placeholder="Enter access password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant/30">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => onOpenChange(false)}
                    className="cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="secondary"
                    disabled={loading}
                    className="flex gap-2 px-6 cursor-pointer"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{loading ? "Creating..." : "Create Link"}</span>
                  </Button>
                </div>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-outline-variant/30 pt-6 lg:pt-0 lg:pl-8 flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-4">Live Preview</h3>
              <div className="bg-white dark:bg-surface-container-lowest border border-outline-variant/50 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                <div className="flex items-start justify-between mb-6">
                  <div className="w-12 h-12 bg-surface-container-high dark:bg-surface-container rounded-xl flex items-center justify-center text-primary dark:text-primary-fixed-dim">
                    <Globe className="w-6 h-6" />
                  </div>
                  <span className="px-2 py-0.5 bg-surface-subtle border border-outline-variant text-[9px] font-bold text-on-surface-variant rounded">
                    PREVIEW
                  </span>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-[9px] font-bold text-primary dark:text-primary-fixed-dim uppercase tracking-widest mb-1">
                      Your Pulse Link
                    </p>
                    <h4 className="text-base font-mono font-bold text-primary dark:text-primary-fixed-dim break-all">
                      {domain}/{alias.trim() || "y8x2k9l"}
                    </h4>
                  </div>

                  <div className="p-4 bg-surface-subtle/50 dark:bg-surface-container/20 rounded-xl border border-outline-variant/30">
                    <div className="flex items-center gap-1.5 mb-1 text-on-surface-variant">
                      <Link2 className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Destination</span>
                    </div>
                    <p className="text-xs text-on-surface-variant font-medium truncate">
                      {destUrl.trim() || "https://example.com/your-destination"}
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-outline-variant/20 flex items-center justify-between gap-4">
                  <div className="p-2 rounded-xl bg-white border border-outline-variant/20">
                    <QRCodeCanvas value={previewUrl} size={64} />
                  </div>
                  <div className="flex-1 text-right">
                    <span className="text-[9px] text-on-surface-variant font-bold uppercase block">QR Ready</span>
                    <span className="text-xs text-on-surface-variant">Scans to {domain}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-primary/5 dark:bg-primary-fixed/5 border border-primary/10 dark:border-primary-fixed-dim/10 p-4 rounded-xl mt-6 lg:mt-0 flex gap-3 items-start">
              <AlertCircle className="w-5 h-5 text-primary dark:text-primary-fixed-dim flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-primary dark:text-primary-fixed-dim">Domain Note</h4>
                <p className="text-[11px] text-on-surface-variant leading-relaxed mt-1">
                  Links work immediately on <span className="font-mono">{defaultHost}</span>. If you own a custom domain, add and verify it in Settings.
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
