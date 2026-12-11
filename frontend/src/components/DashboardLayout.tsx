import * as React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Link2,
  BarChart3,
  Settings,
  Plus,
  HelpCircle,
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
import { DropdownMenu, DropdownMenuItem } from "@/components/ui/dropdown-menu";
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
      href: "/dashboard",
      icon: Link2,
      active: false,
    },
    {
      name: "Analytics",
      href: "/dashboard",
      icon: BarChart3,
      active: location.pathname.startsWith("/dashboard/links/"),
    },
    {
      name: "Settings",
      href: "/dashboard/settings",
      icon: Settings,
      active: location.pathname === "/dashboard/settings",
    },
  ];

  return (
    <div className="min-h-screen flex bg-background text-on-surface">
      {/* Sidebar - Desktop */}
      <aside className="fixed left-0 top-0 h-full flex-col p-4 w-[260px] z-40 hidden md:flex bg-surface-container-lowest border-r border-outline-variant/30">
        <Link to="/" className="mb-10 px-4 flex items-center gap-2.5 hover:opacity-90">
          <div className="w-10 h-10 rounded-xl bg-primary-container flex items-center justify-center text-white font-bold shadow-md shadow-primary/10">
            LP
          </div>
          <div>
            <h1 className="text-base font-bold text-primary dark:text-primary-fixed-dim leading-none">LinkPulse</h1>
            <p className="text-[11px] font-medium text-on-surface-variant mt-0.5">
              {userData?.workspaceTitle || "Pro Workspace"}
            </p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.href}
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
            onClick={() => setIsCreateModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 font-bold py-3 rounded-lg cursor-pointer"
            variant="brand"
          >
            <Plus className="h-4 w-4" />
            <span>Create Link</span>
          </Button>

          <div className="border-t border-outline-variant/30 pt-4 space-y-1">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                toast.info("Documentation is available in the API Credentials tab.");
              }}
              className="flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-low dark:hover:bg-surface-container/20 rounded-lg px-4 py-3 transition-all duration-200"
            >
              <HelpCircle className="h-4.5 w-4.5" />
              <span className="text-sm font-medium">Help &amp; Docs</span>
            </a>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 text-error hover:bg-error-container/20 rounded-lg px-4 py-3 transition-all duration-200 cursor-pointer text-left"
            >
              <LogOut className="h-4.5 w-4.5" />
              <span className="text-sm font-medium">Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar / Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileOpen(false)}
          />
          <aside className="relative flex flex-col p-4 w-[260px] h-full bg-surface-container-lowest border-r border-outline-variant/30 animate-in slide-in-from-left duration-200">
            <div className="flex justify-between items-center mb-8 px-4">
              <Link to="/" className="flex items-center gap-2.5" onClick={() => setIsMobileOpen(false)}>
                <div className="w-8 h-8 rounded-lg bg-primary-container flex items-center justify-center text-white font-bold">
                  LP
                </div>
                <h1 className="text-sm font-bold text-primary dark:text-primary-fixed-dim">LinkPulse</h1>
              </Link>
              <button
                onClick={() => setIsMobileOpen(false)}
                className="p-1 text-on-surface-variant hover:bg-surface-container rounded-lg cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setIsMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200",
                      item.active
                        ? "bg-primary/10 text-primary dark:bg-primary-fixed/20 dark:text-primary-fixed-dim font-semibold"
                        : "text-on-surface-variant hover:bg-surface-container-low"
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-auto space-y-4 pt-6 border-t border-outline-variant/30">
              <Button
                onClick={() => {
                  setIsMobileOpen(false);
                  setIsCreateModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 font-bold cursor-pointer"
                variant="brand"
              >
                <Plus className="h-4 w-4" />
                <span>Create Link</span>
              </Button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 text-error hover:bg-error-container/20 rounded-lg px-4 py-3 transition-all duration-200 cursor-pointer text-left"
              >
                <LogOut className="h-4.5 w-4.5" />
                <span className="text-sm font-medium">Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Canvas */}
      <div className="flex-1 md:ml-[260px] flex flex-col min-h-screen relative overflow-hidden">
        <header className="sticky top-0 z-30 flex justify-between items-center px-6 py-4 bg-surface-container-lowest/80 dark:bg-surface/80 backdrop-blur-md border-b border-outline-variant/20 shadow-xs">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsMobileOpen(true)}
              className="md:hidden text-on-surface-variant hover:bg-surface-container p-1.5 rounded-lg cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden md:flex items-center gap-4 text-sm font-semibold">
              <Link to="/dashboard" className="text-primary dark:text-primary-fixed-dim border-b-2 border-primary pb-0.5 transition-colors">
                Dashboard
              </Link>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  toast.info("Swagger docs are available on the backend at /swagger-ui.html.");
                }}
                className="text-on-surface-variant hover:text-primary dark:hover:text-primary-fixed-dim transition-colors pb-0.5"
              >
                Docs
              </a>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button
              onClick={() => setIsCreateModalOpen(true)}
              className="hidden lg:flex items-center gap-2 text-xs font-bold cursor-pointer"
              variant="default"
              size="sm"
            >
              Shorten URL
            </Button>

            <button
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              className="p-2 text-on-surface-variant hover:bg-surface-container-low dark:hover:bg-surface-container/30 rounded-lg transition-colors cursor-pointer"
              title="Toggle theme"
            >
              <Sun className="h-[18px] w-[18px] hidden dark:block text-warning" />
              <Moon className="h-[18px] w-[18px] block dark:hidden text-primary" />
            </button>

            <DropdownMenu
              trigger={
                <div className="flex items-center gap-2 hover:opacity-90">
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-outline-variant/40 bg-surface-container flex items-center justify-center">
                    {userData?.avatarUrl ? (
                      <img src={userData.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-on-surface-variant" />
                    )}
                  </div>
                  <span className="text-xs font-semibold hidden sm:inline text-on-surface">
                    {userData ? `${userData.firstName} ${userData.lastName}`.trim() : "Loading..."}
                  </span>
                </div>
              }
            >
              <div className="px-4 py-2.5 border-b border-outline-variant/30 bg-surface-subtle/30">
                <p className="text-xs font-bold text-on-surface">
                  {userData ? `${userData.firstName} ${userData.lastName}`.trim() : "User"}
                </p>
                <p className="text-[10px] text-on-surface-variant truncate mt-0.5">{userData?.email}</p>
              </div>
              <DropdownMenuItem onClick={() => navigate("/dashboard/settings")}>
                <Settings className="w-4 h-4" />
                <span>Account Settings</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleLogout()}>
                <LogOut className="w-4 h-4 text-error" />
                <span className="text-error font-semibold">Logout</span>
              </DropdownMenuItem>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-background p-6 md:p-8">{children}</main>
      </div>

      <CreateLinkModal open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen} />
    </div>
  );
}
