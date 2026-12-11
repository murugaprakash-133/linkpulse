import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Link2, Mail, Lock, Key, ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [codeSent, setCodeSent] = React.useState(false);
  const [resetCode, setResetCode] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your email address.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/forgot-password`,
      });

      if (error) {
        toast.error(error.message);
      } else {
        setCodeSent(true);
        toast.success("Security reset link and code sent! Please check your inbox.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to request code");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetCode || !newPassword || !confirmPassword) {
      toast.error("Please fill in all fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: resetCode,
        type: "recovery",
      });

      if (verifyError) {
        toast.error(verifyError.message);
        setLoading(false);
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        toast.error(updateError.message);
      } else {
        setSuccess(true);
        toast.success("Password reset successfully!");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface-bg text-on-surface font-sans relative overflow-hidden">
      <div className="absolute inset-0 pulse-grid-bg opacity-30 pointer-events-none" />

      <main className="flex-grow flex items-center justify-center p-6 z-10">
        <div className="bg-white dark:bg-surface-container-lowest border border-outline-variant/40 rounded-2xl w-full max-w-[440px] p-8 md:p-10 shadow-xl shadow-primary/5 animate-in fade-in zoom-in-95 duration-300">
          <div className="flex flex-col items-center mb-8 text-center">
            <Link to="/" className="flex items-center gap-2 mb-4 hover:opacity-90">
              <Link2 className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold text-primary dark:text-primary-fixed-dim">LinkPulse</span>
            </Link>
          </div>

          {success ? (
            <div className="text-center py-4">
              <div className="w-14 h-14 bg-success/10 text-success rounded-full flex items-center justify-center mb-6 mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h1 className="text-lg md:text-xl font-extrabold text-on-surface mb-2">Password reset</h1>
              <p className="text-xs text-on-surface-variant dark:text-outline-variant mb-6 font-medium leading-relaxed">
                Your password has been successfully updated. You can now sign in with your new credentials.
              </p>
              <Button onClick={() => navigate("/login")} className="w-full font-bold cursor-pointer" variant="default">
                Go to Sign In
              </Button>
            </div>
          ) : !codeSent ? (
            <div>
              <div className="text-center mb-6">
                <h1 className="text-lg md:text-xl font-extrabold text-on-surface mb-2">Reset password</h1>
                <p className="text-xs text-on-surface-variant dark:text-outline-variant font-medium leading-relaxed">
                  Enter your email address and we will send you a 6-digit verification code to reset your password.
                </p>
              </div>

              <form onSubmit={handleRequestCode} className="space-y-4">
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

                <Button
                  type="submit"
                  variant="default"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 mt-2 cursor-pointer font-bold"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{loading ? "Sending..." : "Send Reset Code"}</span>
                </Button>
              </form>

              <div className="mt-6 text-center">
                <Link to="/login" className="inline-flex items-center gap-1 text-xs font-semibold text-on-surface-variant hover:text-primary">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </div>
          ) : (
            <div>
              <div className="text-center mb-6">
                <h1 className="text-lg md:text-xl font-extrabold text-on-surface mb-2">Enter verification code</h1>
                <p className="text-xs text-on-surface-variant dark:text-outline-variant font-medium leading-relaxed">
                  We have sent a verification code to <span className="font-bold text-on-surface">{email}</span>.
                </p>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-on-surface-variant font-medium" htmlFor="code">
                    Verification code
                  </label>
                  <Input
                    id="code"
                    type="text"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ""))}
                    icon={<Key className="w-4 h-4 text-outline" />}
                    className="font-mono text-center tracking-widest text-lg font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-on-surface-variant font-medium" htmlFor="newPassword">
                    New password
                  </label>
                  <Input
                    id="newPassword"
                    type="password"
                    required
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    icon={<Lock className="w-4 h-4 text-outline" />}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-on-surface-variant font-medium" htmlFor="confirmPassword">
                    Confirm new password
                  </label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    required
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    icon={<Lock className="w-4 h-4 text-outline" />}
                  />
                </div>

                <Button
                  type="submit"
                  variant="default"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 mt-2 cursor-pointer font-bold"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{loading ? "Resetting..." : "Reset Password"}</span>
                </Button>
              </form>

              <div className="mt-6 text-center flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setCodeSent(false)}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  Resend verification code
                </button>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-on-surface-variant hover:text-primary"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </div>
          )}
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
