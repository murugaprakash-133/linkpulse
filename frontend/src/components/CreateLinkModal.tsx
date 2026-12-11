import * as React from "react";
import {
  Link2,
  Tag,
  Calendar,
  Lock,
  Activity,
  Globe,
  QrCode,
  Copy,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import type { CustomDomain } from "@/types";
import { toast } from "sonner";

interface CreateLinkModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateLinkModal({ open, onOpenChange }: CreateLinkModalProps) {
  const [destUrl, setDestUrl] = React.useState("");
  const [domain, setDomain] = React.useState("lp.co");
  const [alias, setAlias] = React.useState("");
  const [expirationDate, setExpirationDate] = React.useState("");
  const [tags, setTags] = React.useState("");
  const [clickTracking, setClickTracking] = React.useState(true);
  const [passwordProtect, setPasswordProtect] = React.useState(false);
  const [password, setPassword] = React.useState("");

  const [loading, setLoading] = React.useState(false);
  const [createdLink, setCreatedLink] = React.useState<string | null>(null);
  const [domains, setDomains] = React.useState<CustomDomain[]>([]);

  React.useEffect(() => {
    if (open) {
      setDestUrl("");
      setDomain("lp.co");
      setAlias("");
      setExpirationDate("");
      setTags("");
      setClickTracking(true);
      setPasswordProtect(false);
      setPassword("");
      setCreatedLink(null);

      api
        .getDomains()
        .then((data) => setDomains(data || []))
        .catch(() => toast.error("Failed to load custom domains"));
    }
  }, [open]);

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

    setLoading(true);
    try {
      const aliasToUse = alias.trim() || Math.random().toString(36).substring(2, 9);
      const tagsArray = tags
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      const selectedDomainObj = domains.find((d) => d.domainName === domain);
      const customDomainId = selectedDomainObj ? selectedDomainObj.id : null;

      const newLink = await api.createLink({
        shortCode: aliasToUse,
        originalUrl: destUrl,
        tags: tagsArray,
        expirationDate: expirationDate || undefined,
        passwordProtected: passwordProtect,
        password: passwordProtect ? password : undefined,
        customDomainId,
      });

      toast.success("Link Pulse generated successfully!");
      setCreatedLink(`${domain}/${newLink.shortCode}`);
      window.dispatchEvent(new Event("links-updated"));
    } catch (error: any) {
      toast.error(error.message || "Failed to create short link");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (createdLink) {
      navigator.clipboard.writeText(`https://${createdLink}`);
      toast.success("Short URL copied to clipboard!");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="max-w-5xl">
      <DialogContent onClose={() => onOpenChange(false)} className="p-6 md:p-8 w-full">
        <DialogHeader>
          <DialogTitle>Shorten URL</DialogTitle>
          <DialogDescription>
            Generate a high-performance shortened URL with custom tracking.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-4">
          <div className="lg:col-span-7">
            {createdLink ? (
              <div className="flex flex-col items-center justify-center py-8 text-center h-full">
                <div className="w-16 h-16 bg-success/10 text-success rounded-full flex items-center justify-center mb-6">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold text-on-surface mb-2">Short Link Generated!</h3>
                <p className="text-sm text-on-surface-variant max-w-sm mb-6">
                  Your high-performance LinkPulse redirect is ready to share and track in real-time.
                </p>

                <div className="w-full flex items-center justify-between p-4 bg-surface-container-low dark:bg-surface-subtle border border-primary/20 rounded-xl mb-8">
                  <div className="text-left font-mono font-bold text-primary dark:text-primary-fixed-dim text-lg">
                    {createdLink}
                  </div>
                  <Button variant="outline" size="sm" onClick={handleCopy} className="flex gap-2 cursor-pointer">
                    <Copy className="w-4 h-4" />
                    <span>Copy</span>
                  </Button>
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setCreatedLink(null)} className="cursor-pointer">
                    Shorten Another
                  </Button>
                  <Button variant="brand" onClick={() => onOpenChange(false)} className="cursor-pointer">
                    Go to Dashboard
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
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
                      <option value="lp.co">lp.co</option>
                      <option value="pulse.link">pulse.link</option>
                      {domains.map((dom) => (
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
                      placeholder="custom-alias"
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
                        <p className="text-xs font-bold text-on-surface">Enable click tracking</p>
                        <p className="text-[10px] text-on-surface-variant font-medium">Gather analytics for this link.</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={clickTracking}
                        onChange={(e) => setClickTracking(e.target.checked)}
                      />
                      <div className="w-9 h-5 bg-outline-variant dark:bg-outline rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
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
                          <p className="text-[10px] text-on-surface-variant font-medium">Require a password to access the URL.</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={passwordProtect}
                          onChange={(e) => setPasswordProtect(e.target.checked)}
                        />
                        <div className="w-9 h-5 bg-outline-variant dark:bg-outline rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>

                    {passwordProtect && (
                      <div className="animate-in slide-in-from-top-2 duration-150 pl-11">
                        <Input
                          type="password"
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
                    <p className="text-[9px] font-bold text-primary dark:text-primary-fixed-dim uppercase tracking-widest mb-1">Your Pulse Link</p>
                    <h4 className="text-lg font-mono font-bold text-primary dark:text-primary-fixed-dim break-all">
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

                <div className="mt-6 pt-4 border-t border-outline-variant/20 grid grid-cols-2 gap-4">
                  <div className="text-center p-3 rounded-xl bg-surface-subtle/30 border border-outline-variant/20 flex flex-col items-center justify-center">
                    <span className="text-[9px] text-on-surface-variant font-bold uppercase mb-1">QR Code</span>
                    <QrCode className="w-5 h-5 text-on-surface" />
                  </div>
                  <div className="text-center p-3 rounded-xl border border-dashed border-outline-variant flex flex-col items-center justify-center">
                    <span className="text-[9px] text-on-surface-variant font-bold uppercase mb-1">Analytics</span>
                    <Activity className="w-5 h-5 text-on-surface" />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-primary/5 dark:bg-primary-fixed/5 border border-primary/10 dark:border-primary-fixed-dim/10 p-4 rounded-xl mt-6 lg:mt-0 flex gap-3 items-start">
              <AlertCircle className="w-5 h-5 text-primary dark:text-primary-fixed-dim flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-primary dark:text-primary-fixed-dim">Pro Tip</h4>
                <p className="text-[11px] text-on-surface-variant leading-relaxed mt-1">
                  Custom aliases increase click-through rates by up to 34%. Keep it short, brand-focused, and memorable.
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
