import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Link2,
  ArrowRight,
  Activity,
  Globe,
  Zap,
  Copy,
  Download,
  Sparkles,
  Sun,
  Moon,
  Loader2,
  Check,
  Mail,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTheme } from "@/components/ThemeProvider";
import { useAuth } from "@/context/AuthContext";
import { api, getShortDisplay, getShortUrl } from "@/lib/api";
import { toast } from "sonner";

export default function LandingPage() {
  const navigate = useNavigate();
  const { resolvedTheme, setTheme } = useTheme();
  const { session } = useAuth();

  const [url, setUrl] = React.useState("");
  const [alias, setAlias] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [resultUrl, setResultUrl] = React.useState<string | null>(null);
  const [resultDisplay, setResultDisplay] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const qrRef = React.useRef<HTMLDivElement>(null);

  const handleShorten = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    if (!session) {
      toast.info("Sign in to create and track real short links.");
      navigate("/login");
      return;
    }

    setLoading(true);
    setResultUrl(null);
    setResultDisplay(null);

    try {
      const created = await api.createLink({
        originalUrl: url,
        shortCode: alias.trim() || undefined,
      });
      setResultUrl(getShortUrl(created.shortCode, created.customDomainName));
      setResultDisplay(getShortDisplay(created.shortCode, created.customDomainName));
      toast.success("Short link created!");
    } catch (err: any) {
      toast.error(err.message || "Failed to create short link");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (resultUrl) {
      navigator.clipboard.writeText(resultUrl);
      setCopied(true);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadQr = () => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "linkpulse-qr.png";
    a.click();
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-bg text-on-surface font-sans">
      <nav className="fixed top-0 w-full z-50 flex justify-between items-center px-6 md:px-12 py-4 bg-white/80 dark:bg-surface/80 backdrop-blur-md border-b border-outline-variant/20 shadow-xs">
        <div
          className="flex items-center gap-2 text-lg md:text-xl font-extrabold text-primary dark:text-primary-fixed-dim cursor-pointer"
          onClick={() => navigate("/")}
        >
          <Link2 className="h-6 w-6 text-primary dark:text-primary-fixed-dim" />
          <span>LinkPulse</span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm font-semibold">
          <Link to="/dashboard" className="text-primary dark:text-primary-fixed-dim border-b-2 border-primary pb-0.5">
            Dashboard
          </Link>
          <a href="#features" className="text-on-surface-variant hover:text-primary dark:hover:text-primary-fixed-dim transition-colors pb-0.5">
            Features
          </a>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="p-2 text-on-surface-variant hover:bg-surface-container-low dark:hover:bg-surface-container/30 rounded-lg transition-colors cursor-pointer"
            title="Toggle theme"
          >
            <Sun className="h-4.5 w-4.5 hidden dark:block text-warning" />
            <Moon className="h-4.5 w-4.5 block dark:hidden text-primary" />
          </button>

          <Button
            variant="ghost"
            onClick={() => navigate("/login")}
            className="hidden sm:inline-flex text-xs font-semibold cursor-pointer"
          >
            Sign In
          </Button>
          <Button
            variant="default"
            onClick={() => navigate("/dashboard")}
            className="text-xs font-bold cursor-pointer"
          >
            Get Started
          </Button>
        </div>
      </nav>

      <main className="flex-grow pt-32 pb-20 px-6 max-w-7xl mx-auto w-full">
        <section className="text-center mb-24 max-w-4xl mx-auto flex flex-col items-center">
          <div className="inline-flex items-center gap-2 bg-primary/10 dark:bg-primary-fixed/20 text-primary dark:text-primary-fixed-dim px-4 py-1.5 rounded-full mb-8">
            <Sparkles className="w-4 h-4 fill-current" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider">
              Real-Time Performance Tracking
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold mb-6 tracking-tight text-on-background leading-[1.1]">
            Shorten links. <span className="text-primary dark:text-primary-fixed-dim">Track everything.</span>
          </h1>
          <p className="text-on-surface-variant dark:text-outline-variant max-w-2xl text-base md:text-lg mb-12 leading-relaxed font-medium">
            Transform long URLs into fast, trackable short links with device, referrer, and QR code analytics.
          </p>

          <div className="w-full max-w-3xl pulse-shadow p-6 md:p-8 bg-white dark:bg-surface-container-lowest rounded-2xl border border-outline-variant/50 relative">
            <form onSubmit={handleShorten} className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-7">
                <label className="block text-left text-xs font-bold mb-2 uppercase tracking-wide text-on-surface-variant">
                  Destination URL
                </label>
                <Input
                  type="url"
                  required
                  placeholder="https://very-long-url.com/path/to/something/deep"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  icon={<Link2 className="w-4 h-4 text-outline" />}
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-left text-xs font-bold mb-2 uppercase tracking-wide text-on-surface-variant">
                  Custom Alias
                </label>
                <Input
                  type="text"
                  placeholder="alias"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                />
              </div>
              <div className="md:col-span-2 flex items-end">
                <Button
                  type="submit"
                  variant="brand"
                  disabled={loading}
                  size="lg"
                  className="w-full h-11 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{session ? "Shorten" : "Sign In"}</span>
                </Button>
              </div>
            </form>

            {resultUrl && (
              <div className="mt-8 pt-8 border-t border-outline-variant/30 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-surface-container-low dark:bg-surface-subtle/40 border border-primary/20 rounded-xl gap-4">
                  <div className="flex items-center gap-4">
                    <div ref={qrRef} className="p-1.5 bg-white rounded-xl shadow-xs">
                      <QRCodeCanvas value={resultUrl} size={48} />
                    </div>
                    <div className="text-left">
                      <a
                        href={resultUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono font-bold text-primary dark:text-primary-fixed-dim text-base leading-none hover:underline"
                      >
                        {resultDisplay}
                      </a>
                      <p className="text-xs text-on-surface-variant dark:text-outline-variant truncate max-w-xs mt-1">
                        Redirects to: {url}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <Button
                      onClick={handleCopy}
                      variant="outline"
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer"
                    >
                      {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                      <span>{copied ? "Copied" : "Copy Link"}</span>
                    </Button>
                    <Button onClick={handleDownloadQr} variant="outline" className="px-3 cursor-pointer" title="Download QR">
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <section id="features" className="mb-32">
          <div className="flex flex-col items-center mb-16">
            <h2 className="text-2xl md:text-3xl font-extrabold text-center mb-3">Engineered for Performance</h2>
            <div className="h-1 w-12 bg-primary rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="pulse-shadow p-8 bg-white dark:bg-surface-container-lowest border border-outline-variant/40 rounded-2xl group hover:border-primary/50 dark:hover:border-primary-fixed-dim/50 transition-all duration-300">
              <div className="w-14 h-14 bg-surface-container-low dark:bg-surface-container rounded-2xl flex items-center justify-center mb-6 text-on-surface-variant group-hover:bg-primary/10 group-hover:text-primary dark:group-hover:bg-primary-fixed/20 dark:group-hover:text-primary-fixed-dim transition-all duration-300">
                <Activity className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold mb-3 text-on-surface">Real-time Analytics</h3>
              <p className="text-sm text-on-surface-variant dark:text-outline-variant leading-relaxed mb-6">
                Monitor click velocity, referrers, and device types asynchronously without slowing down visitor redirects.
              </p>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-primary-fixed-dim hover:underline group/link"
              >
                <span>Explore dashboards</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-1" />
              </Link>
            </div>

            <div className="pulse-shadow p-8 bg-white dark:bg-surface-container-lowest border border-outline-variant/40 rounded-2xl group hover:border-primary/50 dark:hover:border-primary-fixed-dim/50 transition-all duration-300">
              <div className="w-14 h-14 bg-surface-container-low dark:bg-surface-container rounded-2xl flex items-center justify-center mb-6 text-on-surface-variant group-hover:bg-primary/10 group-hover:text-primary dark:group-hover:bg-primary-fixed/20 dark:group-hover:text-primary-fixed-dim transition-all duration-300">
                <Globe className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold mb-3 text-on-surface">Optional Custom Domains</h3>
              <p className="text-sm text-on-surface-variant dark:text-outline-variant leading-relaxed mb-6">
                Use LinkPulse immediately out of the box, or connect and verify your own domain via DNS anytime.
              </p>
              <Link
                to="/dashboard/settings"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-primary-fixed-dim hover:underline group/link"
              >
                <span>Domain integration</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-1" />
              </Link>
            </div>

            <div className="pulse-shadow p-8 bg-white dark:bg-surface-container-lowest border border-outline-variant/40 rounded-2xl group hover:border-primary/50 dark:hover:border-primary-fixed-dim/50 transition-all duration-300">
              <div className="w-14 h-14 bg-surface-container-low dark:bg-surface-container rounded-2xl flex items-center justify-center mb-6 text-on-surface-variant group-hover:bg-primary/10 group-hover:text-primary dark:group-hover:bg-primary-fixed/20 dark:group-hover:text-primary-fixed-dim transition-all duration-300">
                <Zap className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold mb-3 text-on-surface">Redis-Cached Redirects</h3>
              <p className="text-sm text-on-surface-variant dark:text-outline-variant leading-relaxed mb-6">
                Active shortcodes are cached in Redis with PostgreSQL fallback, expiration checks, and optional password locks.
              </p>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-primary-fixed-dim hover:underline group/link"
              >
                <span>Open workspace</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-1" />
              </Link>
            </div>
          </div>
        </section>

        <section className="mb-10">
          <div className="bg-primary text-white p-8 md:p-10 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 overflow-hidden relative shadow-lg">
            <div className="z-10 max-w-lg">
              <h4 className="text-xl md:text-2xl font-bold mb-2">Ready to shorten &amp; track?</h4>
              <p className="text-sm opacity-85 leading-relaxed">
                Create your workspace, generate QR codes, manage API keys, and monitor every click from one dashboard.
              </p>
            </div>
            <Button
              onClick={() => navigate("/signup")}
              className="z-10 bg-white text-primary hover:bg-surface-container-high transition-colors font-bold px-6 py-3 cursor-pointer shrink-0"
            >
              Get Started Free
            </Button>
          </div>
        </section>
      </main>

      <footer className="w-full py-12 px-6 md:px-12 bg-surface-container-lowest dark:bg-surface/50 border-t border-outline-variant/30 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div>
            <div className="text-base font-bold text-on-surface flex items-center gap-2 mb-2">
              <Link2 className="h-5 w-5 text-primary" />
              <span>LinkPulse</span>
            </div>
            <p className="text-xs text-on-surface-variant dark:text-outline-variant max-w-xs leading-relaxed">
              Open URL shortener &amp; click analytics platform powered by React, Vite, Spring Boot, PostgreSQL, and Redis.
            </p>
          </div>

          <div className="flex gap-4 text-on-surface-variant">
            <Link to="/dashboard" className="text-xs hover:text-primary transition-colors">Dashboard</Link>
            <Link to="/login" className="text-xs hover:text-primary transition-colors">Sign In</Link>
            <Link to="/signup" className="text-xs hover:text-primary transition-colors">Sign Up</Link>
            <a href="#" className="hover:text-primary"><Globe className="w-4 h-4" /></a>
            <a href="#" className="hover:text-primary"><Mail className="w-4 h-4" /></a>
          </div>
        </div>
      </footer>
    </div>
  );
}
