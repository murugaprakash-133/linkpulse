import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Link2, Mail, Lock, User, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

export default function SignupPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [termsAccepted, setTermsAccepted] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (session) {
      navigate("/dashboard", { replace: true });
    }
  }, [session, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      toast.error("Please fill in all fields.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    if (!termsAccepted) {
      toast.error("Please accept the Terms of Service.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: `${firstName} ${lastName}`,
          },
        },
      });

      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Account created successfully! Welcome to LinkPulse.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to create account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface-bg text-on-surface font-sans relative overflow-hidden">
      <div className="absolute inset-0 pulse-grid-bg opacity-30 pointer-events-none" />

      <main className="flex-grow flex items-center justify-center p-6 z-10">
        <div className="bg-white dark:bg-surface-container-lowest border border-outline-variant/40 rounded-2xl w-full max-w-[480px] p-8 md:p-10 shadow-xl shadow-primary/5 animate-in fade-in zoom-in-95 duration-300">
          <div className="flex flex-col items-center mb-6 text-center">
            <Link to="/" className="flex items-center gap-2 mb-3 hover:opacity-90">
              <Link2 className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold text-primary dark:text-primary-fixed-dim">LinkPulse</span>
            </Link>
            <h1 className="text-xl md:text-2xl font-extrabold text-on-surface mb-1">Create your account</h1>
            <p className="text-xs text-on-surface-variant dark:text-outline-variant font-medium">
              Join over 10k+ creators shortening links
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface-variant font-medium">First name</label>
                <Input
                  type="text"
                  required
                  placeholder="Alex"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  icon={<User className="w-4 h-4 text-outline" />}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface-variant font-medium">Last name</label>
                <Input
                  type="text"
                  required
                  placeholder="Rivera"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  icon={<User className="w-4 h-4 text-outline" />}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface-variant font-medium" htmlFor="email">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                required
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                icon={<Mail className="w-4 h-4 text-outline" />}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface-variant font-medium" htmlFor="password">
                  Password
                </label>
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  icon={<Lock className="w-4 h-4 text-outline" />}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface-variant font-medium" htmlFor="confirmPassword">
                  Confirm
                </label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  icon={<Lock className="w-4 h-4 text-outline" />}
                />
              </div>
            </div>

            <div className="flex items-start gap-3.5 pt-2">
              <input
                id="terms"
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="w-4 h-4 rounded border-outline-variant bg-surface-container-low dark:bg-surface-subtle text-primary focus:ring-primary/20 cursor-pointer mt-0.5"
              />
              <label
                htmlFor="terms"
                className="text-xs text-on-surface-variant dark:text-outline-variant font-medium leading-normal cursor-pointer select-none"
              >
                I agree to the{" "}
                <a href="#" className="text-primary hover:underline font-semibold">Terms of Service</a> and{" "}
                <a href="#" className="text-primary hover:underline font-semibold">Privacy Policy</a>.
              </label>
            </div>

            <Button
              type="submit"
              variant="default"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 mt-4 cursor-pointer font-bold"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? "Creating account..." : "Sign Up"}</span>
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-on-surface-variant dark:text-outline-variant font-medium">
              Already have an account?{" "}
              <Link to="/login" className="text-primary font-bold hover:underline">
                Sign in
              </Link>
            </p>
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
