import type {
  Link,
  User,
  AnalyticsSummary,
  ClicksOverTimePoint,
  DeviceBreakdownPoint,
  CountryBreakdownPoint,
  ReferrerBreakdownPoint,
  CustomDomain,
  ApiKeyItem,
} from "@/types";
import { supabase, getAccessToken, getSessionUser } from "@/lib/supabase";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8080").replace(/\/$/, "");
const SHORT_BASE_URL = (import.meta.env.VITE_SHORT_BASE_URL || API_BASE_URL).replace(/\/$/, "");

export function getDefaultShortHost(): string {
  return SHORT_BASE_URL.replace(/^https?:\/\//, "");
}

export function getShortUrl(shortCode: string, customDomainName?: string | null): string {
  if (customDomainName) {
    return `https://${customDomainName}/${shortCode}`;
  }
  return `${SHORT_BASE_URL}/${shortCode}`;
}

export function getShortDisplay(shortCode: string, customDomainName?: string | null): string {
  if (customDomainName) {
    return `${customDomainName}/${shortCode}`;
  }
  return `${getDefaultShortHost()}/${shortCode}`;
}

export class AuthError extends Error {
  constructor(message: string = "Not authenticated") {
    super(message);
    this.name = "AuthError";
  }
}

async function request(path: string, options: RequestInit = {}) {
  const token = await getAccessToken();
  if (!token) {
    throw new AuthError("No active session JWT available.");
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    await supabase.auth.signOut();
    if (window.location.pathname !== "/login") {
      window.location.assign("/login");
    }
    throw new AuthError("Unauthorized: Session is expired or invalid.");
  }

  if (response.status === 204) {
    return null;
  }

  if (!response.ok) {
    let errorMessage = "An error occurred";
    try {
      const errorJson = await response.json();
      errorMessage = errorJson.message || errorMessage;
    } catch {
      errorMessage = response.statusText || errorMessage;
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

function mapBackendLink(backendLink: any): Link {
  if (!backendLink) return backendLink;
  return {
    id: backendLink.id,
    shortCode: backendLink.shortCode || backendLink.customAlias || "",
    originalUrl: backendLink.destinationUrl || "",
    title:
      backendLink.title ||
      backendLink.destinationUrl?.replace(/^https?:\/\/(www\.)?/, "").split("/")[0] ||
      "Link",
    clicks: backendLink.clickCount || 0,
    createdTime: backendLink.createdAt || new Date().toISOString(),
    status: backendLink.isActive ? "active" : "paused",
    tags: backendLink.tags || [],
    expirationDate: backendLink.expirationDate || undefined,
    passwordProtected: backendLink.isPasswordProtected || false,
    password: backendLink.password || undefined,
    customDomainId: backendLink.customDomainId || null,
    customDomainName: backendLink.customDomainName || null,
    clickTracking: true,
  };
}

function mapStatPointsToCountries(points: any[]): CountryBreakdownPoint[] {
  return (points || []).map((p) => ({
    name: p.name,
    clicks: Number(p.value ?? p.clicks ?? 0),
  }));
}

function mapStatPointsToDevices(points: any[]): DeviceBreakdownPoint[] {
  return (points || []).map((p) => ({
    name: p.name,
    value: Number(p.value ?? 0),
  }));
}

function mapStatPointsToReferrers(points: any[]): ReferrerBreakdownPoint[] {
  return (points || []).map((p) => ({
    name: p.name,
    clicks: Number(p.value ?? p.clicks ?? 0),
    change: p.change,
  }));
}

function mapSummaryResponse(summary: any): AnalyticsSummary {
  return {
    totalClicks: Number(summary?.totalClicks ?? 0),
    uniqueVisitors: Number(summary?.uniqueVisitors ?? 0),
    clickThroughRate: Number(summary?.clickThroughRate ?? 0),
    topCountry: summary?.topCountry,
    clicksOverTime: (summary?.clicksOverTime || []) as ClicksOverTimePoint[],
    deviceBreakdown: mapStatPointsToDevices(summary?.deviceBreakdown),
    countriesBreakdown: mapStatPointsToCountries(summary?.countriesBreakdown),
    topReferrers: mapStatPointsToReferrers(summary?.topReferrers),
  };
}

export const api = {
  // USER (Sourced from Supabase auth session)
  getUser: async (): Promise<User | null> => {
    const user = await getSessionUser();
    if (!user) return null;
    const fullName = user.user_metadata?.name || "";
    return {
      id: user.id,
      firstName: fullName.split(" ")[0] || "User",
      lastName: fullName.split(" ").slice(1).join(" ") || "",
      email: user.email || "",
      workspaceTitle: user.user_metadata?.workspaceTitle || "My Workspace",
      avatarUrl:
        user.user_metadata?.avatar_url ||
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256",
    };
  },

  updateUser: async (userUpdate: Partial<User>) => {
    const { data, error } = await supabase.auth.updateUser({
      data: {
        name: `${userUpdate.firstName || ""} ${userUpdate.lastName || ""}`.trim() || undefined,
        workspaceTitle: userUpdate.workspaceTitle,
      },
    });
    if (error) throw error;
    return data;
  },

  // LINKS
  getLinks: async (
    page: number = 0,
    size: number = 10
  ): Promise<{ content: Link[]; totalElements: number }> => {
    const res = await request(`/api/links?page=${page}&size=${size}`);
    return {
      content: (res.content || []).map(mapBackendLink),
      totalElements: res.totalElements || 0,
    };
  },

  getLink: async (id: string): Promise<Link> => {
    const res = await request(`/api/links/${id}`);
    return mapBackendLink(res);
  },

  createLink: async (linkData: {
    originalUrl: string;
    shortCode?: string;
    title?: string;
    customDomainId?: string | null;
    expirationDate?: string;
    passwordProtected?: boolean;
    password?: string;
    tags?: string[];
  }): Promise<Link> => {
    const payload = {
      destinationUrl: linkData.originalUrl,
      customAlias: linkData.shortCode || null,
      title: linkData.title || null,
      customDomainId: linkData.customDomainId || null,
      expirationDate: linkData.expirationDate || null,
      isPasswordProtected: linkData.passwordProtected || false,
      password: linkData.password || null,
      tags: linkData.tags || [],
    };
    const res = await request(`/api/links`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return mapBackendLink(res);
  },

  updateLink: async (id: string, linkData: Partial<Link>): Promise<Link> => {
    const payload = {
      destinationUrl: linkData.originalUrl,
      customAlias: linkData.shortCode || null,
      title: linkData.title || null,
      expirationDate: linkData.expirationDate || null,
      isPasswordProtected: linkData.passwordProtected || false,
      password: linkData.password || null,
      tags: linkData.tags || [],
    };
    const res = await request(`/api/links/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return mapBackendLink(res);
  },

  deleteLink: async (id: string): Promise<void> => {
    return request(`/api/links/${id}`, {
      method: "DELETE",
    });
  },

  toggleLinkStatus: async (id: string): Promise<Link> => {
    const res = await request(`/api/links/${id}/toggle-status`, {
      method: "POST",
    });
    return mapBackendLink(res);
  },

  exportLinksCsv: async (): Promise<void> => {
    const token = await getAccessToken();
    if (!token) throw new AuthError("No active session JWT available.");
    const response = await fetch(`${API_BASE_URL}/api/links/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      throw new Error("Failed to export CSV");
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "linkpulse-links.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },

  // ANALYTICS
  getWorkspaceAnalytics: async (range: string = "30d"): Promise<AnalyticsSummary> => {
    const res = await request(`/api/analytics/overview?range=${range}`);
    return mapSummaryResponse(res);
  },

  getLinkAnalytics: async (
    id: string,
    range: string = "30d"
  ): Promise<AnalyticsSummary & { link: Link }> => {
    const [link, summary, timeseries, geography, devices, referrers] = await Promise.all([
      request(`/api/links/${id}`),
      request(`/api/analytics/links/${id}/summary`),
      request(`/api/analytics/links/${id}/timeseries?range=${range}`),
      request(`/api/analytics/links/${id}/geography`),
      request(`/api/analytics/links/${id}/devices`),
      request(`/api/analytics/links/${id}/referrers`),
    ]);

    return {
      link: mapBackendLink(link),
      totalClicks: Number(summary.totalClicks ?? 0),
      uniqueVisitors: Number(summary.uniqueVisitors ?? 0),
      clickThroughRate: Number(summary.clickThroughRate ?? 0),
      topCountry: summary.topCountry,
      clicksOverTime: timeseries || [],
      deviceBreakdown: mapStatPointsToDevices(devices),
      countriesBreakdown: mapStatPointsToCountries(geography),
      topReferrers: mapStatPointsToReferrers(referrers),
    };
  },

  // PUBLIC PASSWORD UNLOCK
  verifyLinkPassword: async (
    shortCode: string,
    password: string,
    domain?: string | null
  ): Promise<string> => {
    const response = await fetch(
      `${API_BASE_URL}/api/public/links/${encodeURIComponent(shortCode)}/verify-password`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, domain: domain || null }),
      }
    );
    if (!response.ok) {
      let message = "Incorrect password";
      try {
        const err = await response.json();
        message = err.message || message;
      } catch {
        // ignore
      }
      throw new Error(message);
    }
    const data = await response.json();
    return data.destinationUrl;
  },

  // DOMAINS
  getDomains: async (): Promise<CustomDomain[]> => {
    return request("/api/domains");
  },

  addDomain: async (data: { domainName: string }): Promise<CustomDomain> => {
    return request("/api/domains", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  verifyDomain: async (id: string): Promise<CustomDomain> => {
    return request(`/api/domains/${id}/verify`, {
      method: "POST",
    });
  },

  deleteDomain: async (id: string): Promise<void> => {
    return request(`/api/domains/${id}`, {
      method: "DELETE",
    });
  },

  // API KEYS
  getApiKeys: async (): Promise<ApiKeyItem[]> => {
    return request("/api/keys");
  },

  createApiKey: async (label: string): Promise<ApiKeyItem> => {
    return request("/api/keys", {
      method: "POST",
      body: JSON.stringify({ label }),
    });
  },

  revokeApiKey: async (id: string): Promise<void> => {
    return request(`/api/keys/${id}`, {
      method: "DELETE",
    });
  },
};
