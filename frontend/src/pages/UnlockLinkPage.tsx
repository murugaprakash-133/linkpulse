import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Link2, Lock, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { toast } from "sonner";

export default function UnlockLinkPage() {
  const { shortCode } = useParams<{ shortCode: string }>();
  const [searchParams] = useSearchParams();
  const domain = searchParams.get("domain");

  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shortCode || !password) return;

    setLoading(true);
    try {
      const destinationUrl = await api.verifyLinkPassword(shortCode, password, domain);
      window.location.assign(destinationUrl);
    } catch (err: any) {
      toast.error(err.message || "Incorrect password");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface-bg text-on-surface font-sans relative overflow-hidden">
      <div className="absolute inset-0 pulse-grid-bg opacity-30 pointer-events-none" />

      <main className="flex-grow flex items-center justify-center p-6 z-10">
        <div className="bg-white dark:bg-surface-container-lowest border border-outline-variant/40 rounded-2xl w-full max-w-[440px] p-8 md:p-10 shadow-xl shadow-primary/5">
          <div className="flex flex-col items-center mb-6 text-center">
            <Link to="/" className="flex items-center gap-2 mb-4 hover:opacity-90">
              <Link2 className="h-7 w-7 text-primary" />
              <span className="text-xl font-bold text-primary dark:text-primary-fixed-dim">LinkPulse</span>
            </Link>
            <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-on-surface mb-1">Protected Link</h1>
            <p className="text-xs text-on-surface-variant font-medium">
              Enter the access password for <span className="font-mono font-bold text-primary">/{shortCode}</span>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="password"
              required
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              icon={<Lock className="w-4 h-4 text-outline" />}
            />
            <Button
              type="submit"
              variant="brand"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 font-bold cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              <span>{loading ? "Verifying..." : "Continue to Destination"}</span>
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
