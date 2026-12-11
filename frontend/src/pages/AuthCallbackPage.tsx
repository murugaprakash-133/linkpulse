import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  React.useEffect(() => {
    const code = searchParams.get("code");
    const next = searchParams.get("next") || "/dashboard";

    async function handleCallback() {
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          navigate(next, { replace: true });
          return;
        }
      } else {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          navigate(next, { replace: true });
          return;
        }
      }
      navigate("/login", { replace: true });
    }

    handleCallback();
  }, [navigate, searchParams]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface-bg text-on-surface gap-3">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
      <p className="text-xs font-medium text-on-surface-variant">Completing authentication...</p>
    </div>
  );
}
