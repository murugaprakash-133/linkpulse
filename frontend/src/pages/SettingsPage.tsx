import * as React from "react";
import {
  User,
  Lock,
  Trash2,
  Save,
  Key,
  Globe,
  Plus,
  Copy,
  Mail,
  CreditCard,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import type { User as UserType, CustomDomain, ApiKeyItem } from "@/types";
import { toast } from "sonner";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = React.useState("profile");
  const [userData, setUserData] = React.useState<UserType | null>(null);
  const [loading, setLoading] = React.useState(true);

  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [workspaceTitle, setWorkspaceTitle] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [updatingPassword, setUpdatingPassword] = React.useState(false);

  const [domains, setDomains] = React.useState<CustomDomain[]>([]);
  const [newDomain, setNewDomain] = React.useState("");

  const [apiKeys, setApiKeys] = React.useState<ApiKeyItem[]>([]);
  const [keyName, setKeyName] = React.useState("");
  const [generatedKey, setGeneratedKey] = React.useState<string | null>(null);

  const fetchDomains = async () => {
    try {
      const data = await api.getDomains();
      setDomains(data || []);
    } catch (err) {
      console.error("Failed to load domains:", err);
    }
  };

  const fetchApiKeys = async () => {
    try {
      const data = await api.getApiKeys();
      setApiKeys(data || []);
    } catch (err) {
      console.error("Failed to load API keys:", err);
    }
  };

  React.useEffect(() => {
    api.getUser().then((user) => {
      if (user) {
        setUserData(user);
        setFirstName(user.firstName);
        setLastName(user.lastName);
        setEmail(user.email);
        setWorkspaceTitle(user.workspaceTitle);
      }
      setLoading(false);
    });
    fetchDomains();
    fetchApiKeys();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.updateUser({
        firstName,
        lastName,
        email,
        workspaceTitle,
      });
      const updatedUser = await api.getUser();
      setUserData(updatedUser);
      toast.success("Profile saved successfully.");
      window.dispatchEvent(new Event("links-updated"));
    } catch {
      toast.error("Failed to save profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) {
      toast.error("Please fill in password fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    setUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        toast.error(error.message);
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        toast.success("Security password updated successfully.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update password");
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomain) return;

    if (domains.some((d) => (d.domainName || "").toLowerCase() === newDomain.toLowerCase())) {
      toast.error("Domain already listed.");
      return;
    }

    try {
      await api.addDomain({ domainName: newDomain });
      setNewDomain("");
      toast.success("Domain added. Please configure your CNAME mapping.");
      fetchDomains();
    } catch (error: any) {
      toast.error(error.message || "Failed to add domain");
    }
  };

  const handleGenerateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName) return;

    try {
      const data = await api.createApiKey(keyName);
      setGeneratedKey(data.rawKey || data.maskedKey);
      setKeyName("");
      toast.success("API key generated. Copy it now!");
      fetchApiKeys();
    } catch (error: any) {
      toast.error(error.message || "Failed to generate API Key");
    }
  };

  const handleDeleteDomain = async (id: string) => {
    if (confirm("Are you sure you want to remove this custom domain?")) {
      try {
        await api.deleteDomain(id);
        toast.success("Domain removed successfully.");
        fetchDomains();
      } catch (error: any) {
        toast.error(error.message || "Failed to remove domain");
      }
    }
  };

  const handleRevokeApiKey = async (id: string) => {
    if (confirm("Are you sure you want to revoke this API key? This cannot be undone.")) {
      try {
        await api.revokeApiKey(id);
        toast.success("API key revoked successfully.");
        fetchApiKeys();
      } catch (error: any) {
        toast.error(error.message || "Failed to revoke API key");
      }
    }
  };

  const handleDeleteAccount = () => {
    if (
      confirm(
        "WARNING: This will permanently wipe out your workspace, links, and all analytics data. Do you wish to continue?"
      )
    ) {
      toast.success("Account deletion request submitted.");
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[300px]">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-300">
        <div>
          <h2 className="text-xl md:text-2xl font-extrabold text-on-surface">Settings</h2>
          <p className="text-xs md:text-sm text-on-surface-variant font-medium mt-0.5">
            Manage your account configurations, domains, APIs, and workspace settings.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="profile">
              <User className="w-4.5 h-4.5" />
              <span>Profile</span>
            </TabsTrigger>
            <TabsTrigger value="domains">
              <Globe className="w-4.5 h-4.5" />
              <span>Custom Domains</span>
            </TabsTrigger>
            <TabsTrigger value="apiKeys">
              <Key className="w-4.5 h-4.5" />
              <span>API Credentials</span>
            </TabsTrigger>
            <TabsTrigger value="billing">
              <CreditCard className="w-4.5 h-4.5" />
              <span>Billing</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader className="bg-surface-subtle/30">
                <CardTitle>General Information</CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                  <div className="md:col-span-4 flex flex-col items-center">
                    <div className="relative group cursor-pointer w-28 h-28 rounded-full overflow-hidden border-4 border-surface-container-high shadow-md">
                      <img
                        src={
                          userData?.avatarUrl ||
                          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256"
                        }
                        alt="Profile photo"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-primary/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Plus className="w-6 h-6 text-white" />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toast.success("Photo picker launched...")}
                      className="mt-3 text-xs font-bold text-primary hover:underline cursor-pointer"
                    >
                      Change Photo
                    </button>
                    <p className="text-[9px] font-mono text-on-surface-variant dark:text-outline-variant mt-1.5 uppercase tracking-wider">
                      JPG, GIF or PNG. Max size 800k.
                    </p>
                  </div>

                  <form onSubmit={handleSaveProfile} className="md:col-span-8 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-on-surface-variant font-medium">First name</label>
                        <Input type="text" required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-on-surface-variant font-medium">Last name</label>
                        <Input type="text" required value={lastName} onChange={(e) => setLastName(e.target.value)} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-on-surface-variant font-medium">Email address</label>
                      <Input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        icon={<Mail className="w-4 h-4" />}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-on-surface-variant font-medium">Workspace Title</label>
                      <Input
                        type="text"
                        required
                        value={workspaceTitle}
                        onChange={(e) => setWorkspaceTitle(e.target.value)}
                      />
                    </div>

                    <div className="flex justify-end pt-3 border-t border-outline-variant/30 mt-6">
                      <Button type="submit" variant="secondary" disabled={savingProfile} className="flex gap-2 px-6 cursor-pointer">
                        {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        <span>Save Changes</span>
                      </Button>
                    </div>
                  </form>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="bg-surface-subtle/30 flex flex-row items-center justify-between border-b border-outline-variant/30">
                <div>
                  <CardTitle>Security &amp; Password</CardTitle>
                </div>
                <span className="bg-success/15 text-success text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  Secure
                </span>
              </CardHeader>
              <CardContent className="pt-6">
                <p className="text-xs text-on-surface-variant dark:text-outline-variant mb-6 leading-relaxed">
                  Ensure your account uses a strong, random password.
                </p>

                <form onSubmit={handleUpdatePassword} className="max-w-2xl space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-on-surface-variant font-medium">Current Password</label>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      icon={<Lock className="w-4 h-4" />}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-on-surface-variant font-medium">New Password</label>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        icon={<Lock className="w-4 h-4" />}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-on-surface-variant font-medium">Confirm New Password</label>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        icon={<Lock className="w-4 h-4" />}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-3 border-t border-outline-variant/30 mt-6">
                    <Button type="submit" variant="brand" disabled={updatingPassword} className="cursor-pointer">
                      {updatingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Update Password</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="border-error/20 bg-error-container/5 dark:bg-error/5">
              <CardContent className="p-6 md:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                <div>
                  <h3 className="text-base font-bold text-error">Delete Account</h3>
                  <p className="text-xs text-on-surface-variant dark:text-outline-variant leading-relaxed mt-1">
                    Once you delete your account, there is no going back. Please be certain.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="px-5 py-2.5 bg-error hover:bg-error/90 text-white rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Account</span>
                </button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="domains" className="space-y-6">
            <Card>
              <CardHeader className="bg-surface-subtle/30">
                <CardTitle>Branded Links</CardTitle>
                <CardDescription>Branded custom domains for shortcode redirection.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleAddDomain} className="flex gap-4 max-w-xl mb-8">
                  <div className="flex-1">
                    <Input
                      type="text"
                      required
                      placeholder="e.g. go.mycompany.com"
                      value={newDomain}
                      onChange={(e) => setNewDomain(e.target.value)}
                      icon={<Globe className="w-4 h-4 text-outline" />}
                    />
                  </div>
                  <Button type="submit" variant="brand" className="flex gap-2 cursor-pointer">
                    <Plus className="w-4 h-4" />
                    <span>Add Domain</span>
                  </Button>
                </form>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Domain Name</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {domains.map((dom) => (
                      <TableRow key={dom.id || dom.domainName}>
                        <TableCell className="font-mono font-bold text-on-surface">{dom.domainName}</TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                              dom.verified ? "bg-success/15 text-success" : "bg-warning/15 text-warning"
                            }`}
                          >
                            {dom.verified ? "Active" : "Pending"}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs">Custom</TableCell>
                        <TableCell className="text-right">
                          <button
                            onClick={() => handleDeleteDomain(dom.id)}
                            className="text-xs font-bold text-error hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="apiKeys" className="space-y-6">
            <Card>
              <CardHeader className="bg-surface-subtle/30">
                <CardTitle>Integrations &amp; API Credentials</CardTitle>
                <CardDescription>Generate private API tokens to shorten URLs programmatically.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleGenerateApiKey} className="flex gap-4 max-w-xl mb-6">
                  <div className="flex-1">
                    <Input
                      type="text"
                      required
                      placeholder="e.g. Production Analytics"
                      value={keyName}
                      onChange={(e) => setKeyName(e.target.value)}
                    />
                  </div>
                  <Button type="submit" variant="brand" className="cursor-pointer">
                    Create Key
                  </Button>
                </form>

                {generatedKey && (
                  <div className="p-4 bg-primary/5 dark:bg-primary-fixed/5 border border-primary/20 dark:border-primary-fixed-dim/20 rounded-xl mb-8 animate-in fade-in zoom-in-95 duration-200">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="text-xs font-bold text-primary dark:text-primary-fixed-dim">
                          API Key Generated successfully!
                        </h4>
                        <p className="text-[10px] text-on-surface-variant dark:text-outline-variant mt-1 leading-normal">
                          For security reasons, this token will not be displayed again. Make sure to copy it now!
                        </p>

                        <div className="flex items-center justify-between p-3 bg-white dark:bg-surface-container border border-outline-variant/40 rounded-lg mt-3">
                          <span className="font-mono text-xs font-bold text-on-surface break-all">{generatedKey}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 cursor-pointer"
                            onClick={() => {
                              navigator.clipboard.writeText(generatedKey);
                              toast.success("API Key copied!");
                            }}
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Key Identifier</TableHead>
                      <TableHead>Secret Prefix</TableHead>
                      <TableHead>Created Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {apiKeys.map((key) => (
                      <TableRow key={key.id}>
                        <TableCell className="font-bold text-on-surface">{key.label}</TableCell>
                        <TableCell className="font-mono text-xs">{key.maskedKey}</TableCell>
                        <TableCell className="text-xs">
                          {new Date(key.createdTime).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </TableCell>
                        <TableCell className="text-right">
                          <button
                            onClick={() => handleRevokeApiKey(key.id)}
                            className="text-xs font-bold text-error hover:underline cursor-pointer"
                          >
                            Revoke
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="billing" className="space-y-6">
            <Card>
              <CardHeader className="bg-surface-subtle/30">
                <CardTitle>Billing &amp; Invoices</CardTitle>
                <CardDescription>Current tier plan: Pro Workspace.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
                  <div className="p-6 bg-surface-container-low dark:bg-surface-container/20 rounded-xl border border-outline-variant/30 flex justify-between items-center">
                    <div>
                      <p className="text-xs font-mono font-bold text-primary dark:text-primary-fixed-dim uppercase tracking-wider">
                        Plan Tier
                      </p>
                      <h4 className="text-lg font-bold text-on-surface mt-1">Pro Plan</h4>
                      <p className="text-[10px] text-on-surface-variant dark:text-outline-variant mt-0.5">
                        $29 / month billing
                      </p>
                    </div>
                    <Button variant="outline" className="cursor-pointer">
                      Upgrade Plan
                    </Button>
                  </div>

                  <div className="p-6 bg-surface-container-low dark:bg-surface-container/20 rounded-xl border border-outline-variant/30 flex justify-between items-center">
                    <div>
                      <p className="text-xs font-mono font-bold text-secondary uppercase tracking-wider">Payment Method</p>
                      <h4 className="text-sm font-bold text-on-surface mt-1.5 flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-on-surface-variant" />
                        <span>Visa ending in •••• 4242</span>
                      </h4>
                    </div>
                    <Button variant="outline" className="cursor-pointer">
                      Edit card
                    </Button>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-on-surface mb-4 uppercase tracking-wider">Payment Invoices</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice ID</TableHead>
                      <TableHead>Invoice Date</TableHead>
                      <TableHead>Amount Paid</TableHead>
                      <TableHead>Billing Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-mono text-xs font-bold text-on-surface">INV-2024-001</TableCell>
                      <TableCell className="text-xs">Oct 01, 2024</TableCell>
                      <TableCell className="text-xs font-bold">$29.00</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 bg-success/15 text-success rounded uppercase tracking-wider">
                          Paid
                        </span>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
