import * as React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Link2,
  BarChart3,
  Settings,
  Plus,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CreateLinkModal } from "@/components/CreateLinkModal";
import { useTheme } from "@/components/ThemeProvider";
import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import type { User as UserType } from "@/types";
import { toast } from "sonner";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { resolvedTheme, setTheme } = useTheme();
  const [isMobileOpen, setIsMobileOpen] = React.useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [userData, setUserData] = React.useState<UserType | null>(null);

  const handleLogout = async (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    try {
      await supabase.auth.signOut();
      toast.success("Logged out successfully");
      navigate("/login");
    } catch (err: any) {
      toast.error(err.message || "Logout failed");
    }
  };

  React.useEffect(() => {
    api.getUser().then((user) => setUserData(user));

    const handleUserUpdate = () => {
      api.getUser().then((user) => setUserData(user));
    };
    window.addEventListener("links-updated", handleUserUpdate);
    return () => window.removeEventListener("links-updated", handleUserUpdate);
  }, []);

  const navItems = [
    {
      name: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      active: location.pathname === "/dashboard",
    },
    {
      name: "Links",
      href: "/dashboard/links",
      icon: Link2,
      active: location.pathname === "/dashboard/links",
    },
    {
      name: "Analytics",
      href: "/dashboard/analytics",
      icon: BarChart3,
      active:
        location.pathname === "/dashboard/analytics" ||
        location.pathname.startsWith("/dashboard/links/"),
    },
    {
      name: "Settings",
      href: "/dashboard/settings",
      icon: Settings,
      active: location.pathname === "/dashboard/settings",
    },
  ];

  const displayName = userData
    ? `${userData.firstName} ${userData.lastName}`.trim() || "User"
    : "Loading...";

  const renderSidebarContent = (isMobile: boolean) => (
    <>
      <div className="mb-8 px-2 flex items-center justify-between gap-2">
        <Link
          to="/"
          onClick={() => isMobile && setIsMobileOpen(false)}
          className="flex items-center gap-2.5 hover:opacity-90 min-w-0"
        >
          <div className="w-9 h-9 rounded-xl bg-primary-container flex items-center justify-center text-white font-bold shadow-md shadow-primary/10 shrink-0">
            LP
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-primary dark:text-primary-fixed-dim leading-none">LinkPulse</h1>
            <p className="text-[11px] font-medium text-on-surface-variant mt-0.5 truncate">
              {userData?.workspaceTitle || "Workspace"}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="p-2 text-on-surface-variant hover:bg-surface-container-low dark:hover:bg-surface-container/30 rounded-lg transition-colors cursor-pointer"
            title="Toggle theme"
          >
            <Sun className="h-4 w-4 hidden dark:block text-warning" />
            <Moon className="h-4 w-4 block dark:hidden text-primary" />
          </button>

          {isMobile && (
            <button
              type="button"
              onClick={() => setIsMobileOpen(false)}
              className="p-1.5 text-on-surface-variant hover:bg-surface-container rounded-lg cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              to={item.href}
              onClick={() => isMobile && setIsMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200 hover:bg-surface-container-low dark:hover:bg-surface-container/20 hover:text-primary dark:hover:text-primary-fixed-dim",
                item.active
                  ? "bg-primary/10 text-primary dark:bg-primary-fixed/20 dark:text-primary-fixed-dim font-semibold"
                  : "text-on-surface-variant"
              )}
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-4 pt-6">
        <Button
          onClick={() => {
            if (isMobile) setIsMobileOpen(false);
            setIsCreateModalOpen(true);
          }}
          className="w-full flex items-center justify-center gap-2 font-bold py-3 rounded-lg cursor-pointer"
          variant="brand"
        >
          <Plus className="h-4 w-4" />
          <span>Create Link</span>
        </Button>

        {/* Account Section in Sidebar */}
        <div className="border-t border-outline-variant/30 pt-4 space-y-2">
          <button
            type="button"
            onClick={() => {
              if (isMobile) setIsMobileOpen(false);
              navigate("/dashboard/settings");
            }}
            className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-container-low dark:hover:bg-surface-container/20 transition-colors text-left cursor-pointer"
            title="Account Settings"
          >
            <div className="w-9 h-9 rounded-full overflow-hidden border border-outline-variant/40 bg-surface-container flex items-center justify-center shrink-0">
              {userData?.avatarUrl ? (
                <img src={userData.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <User className="w-4 h-4 text-on-surface-variant" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-on-surface truncate">{displayName}</p>
              <p className="text-[10px] text-on-surface-variant truncate">{userData?.email || ""}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 text-error hover:bg-error-container/20 rounded-lg px-4 py-2.5 transition-all duration-200 cursor-pointer text-left"
          >
            <LogOut className="h-4 w-4" />
            <span className="text-sm font-medium">Logout</span>
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-background text-on-surface">
      {/* Sidebar - Desktop */}
      <aside className="fixed left-0 top-0 h-full flex-col p-4 w-[260px] z-40 hidden md:flex bg-surface-container-lowest border-r border-outline-variant/30">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Sidebar / Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileOpen(false)}
          />
          <aside className="relative flex flex-col p-4 w-[260px] h-full bg-surface-container-lowest border-r border-outline-variant/30 animate-in slide-in-from-left duration-200">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Canvas (no desktop top bar) */}
      <div className="flex-1 md:ml-[260px] flex flex-col min-h-screen relative overflow-hidden">
        <div className="md:hidden flex items-center justify-between px-4 py-3 bg-surface-container-lowest border-b border-outline-variant/20">
          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="text-on-surface-variant hover:bg-surface-container p-1.5 rounded-lg cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-primary dark:text-primary-fixed-dim">LinkPulse</span>
          <div className="w-8" />
        </div>

        <main className="flex-1 overflow-y-auto bg-background p-6 md:p-8">{children}</main>
      </div>

      <CreateLinkModal open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen} />
    </div>
  );
}
