import { Link, useNavigate } from "react-router-dom";
import { Link2, AlertCircle, ArrowLeft, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface-bg text-on-surface font-sans relative overflow-hidden">
      <div className="absolute inset-0 pulse-grid-bg opacity-30 pointer-events-none" />

      <main className="flex-grow flex items-center justify-center p-6 z-10">
        <div className="bg-white dark:bg-surface-container-lowest border border-outline-variant/40 rounded-2xl w-full max-w-[480px] p-8 md:p-10 shadow-xl shadow-primary/5 text-center animate-in fade-in zoom-in-95 duration-300">
          <div className="flex justify-center mb-6">
            <Link to="/" className="flex items-center gap-2 hover:opacity-95">
              <Link2 className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold text-primary dark:text-primary-fixed-dim">LinkPulse</span>
            </Link>
          </div>

          <div className="w-16 h-16 bg-error/10 text-error rounded-full flex items-center justify-center mb-6 mx-auto">
            <AlertCircle className="w-10 h-10" />
          </div>

          <h1 className="text-xl md:text-2xl font-extrabold text-on-surface mb-3">Link Expired or Invalid</h1>
          <p className="text-xs md:text-sm text-on-surface-variant dark:text-outline-variant font-medium leading-relaxed mb-8 max-w-sm mx-auto">
            The link you are trying to reach has either expired, been paused by its creator, or does not exist. Check spelling or request a new link from the creator.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={() => navigate("/")}
              className="flex-1 flex items-center justify-center gap-2 font-bold cursor-pointer"
              variant="default"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Button>

            <Button
              onClick={() => toast.info("Contact support@linkpulse.io for assistance.")}
              className="flex-1 flex items-center justify-center gap-2 font-bold cursor-pointer"
              variant="outline"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Get Support</span>
            </Button>
          </div>
        </div>
      </main>

      <footer className="py-6 px-6 text-center border-t border-outline-variant/30 bg-surface-container-lowest z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] font-mono text-on-surface-variant">
          <span>© 2024 LinkPulse Infrastructure. All rights reserved.</span>
          <div className="flex gap-6">
            <a href="#" className="hover:text-primary transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-primary transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-primary transition-colors">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
