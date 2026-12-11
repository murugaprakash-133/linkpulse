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

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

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
  headers.set("Content-Type", "application/json");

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
    clickTracking: true,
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
    customDomainId?: string | null;
    expirationDate?: string;
    passwordProtected?: boolean;
    password?: string;
    tags?: string[];
  }): Promise<Link> => {
    const payload = {
      destinationUrl: linkData.originalUrl,
      customAlias: linkData.shortCode || null,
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

  // ANALYTICS
  getLinkSummary: async (id: string): Promise<AnalyticsSummary> => {
    return request(`/api/analytics/links/${id}/summary`);
  },

  getLinkTimeseries: async (id: string, range: string = "30d"): Promise<ClicksOverTimePoint[]> => {
    return request(`/api/analytics/links/${id}/timeseries?range=${range}`);
  },

  getLinkGeography: async (id: string): Promise<CountryBreakdownPoint[]> => {
    return request(`/api/analytics/links/${id}/geography`);
  },

  getLinkDevices: async (id: string): Promise<DeviceBreakdownPoint[]> => {
    return request(`/api/analytics/links/${id}/devices`);
  },

  getLinkReferrers: async (id: string): Promise<ReferrerBreakdownPoint[]> => {
    return request(`/api/analytics/links/${id}/referrers`);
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
      totalClicks: summary.totalClicks,
      uniqueVisitors: summary.uniqueVisitors,
      clickThroughRate: summary.clickThroughRate,
      clicksOverTime: timeseries,
      deviceBreakdown: devices,
      countriesBreakdown: geography,
      topReferrers: referrers,
    };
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
    return request(`/api/keys?label=${encodeURIComponent(label)}`, {
      method: "POST",
    });
  },

  revokeApiKey: async (id: string): Promise<void> => {
    return request(`/api/keys/${id}`, {
      method: "DELETE",
    });
  },
};
