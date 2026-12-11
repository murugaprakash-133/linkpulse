export interface Link {
  id: string;
  shortCode: string;
  originalUrl: string;
  title: string;
  clicks: number;
  createdTime: string;
  status: "active" | "paused";
  tags: string[];
  expirationDate?: string;
  passwordProtected: boolean;
  password?: string;
  customDomainId?: string | null;
  customDomainName?: string | null;
  clickTracking: boolean;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  workspaceTitle: string;
  avatarUrl: string;
}

export interface ClicksOverTimePoint {
  date: string;
  clicks: number;
}

export interface DeviceBreakdownPoint {
  name: string;
  value: number;
}

export interface CountryBreakdownPoint {
  name: string;
  clicks: number;
}

export interface ReferrerBreakdownPoint {
  name: string;
  clicks: number;
  change?: number;
}

export interface AnalyticsSummary {
  totalClicks: number;
  uniqueVisitors: number;
  clickThroughRate: number;
  topCountry?: string;
  clicksOverTime: ClicksOverTimePoint[];
  deviceBreakdown: DeviceBreakdownPoint[];
  countriesBreakdown: CountryBreakdownPoint[];
  topReferrers: ReferrerBreakdownPoint[];
}

export interface CustomDomain {
  id: string;
  domainName: string;
  verificationStatus: string;
  verificationToken?: string;
  cnameTarget?: string;
  verifiedAt?: string;
  createdAt?: string;
}

export interface ApiKeyItem {
  id: string;
  label: string;
  maskedKey: string;
  rawKey?: string;
  createdAt?: string;
  lastUsedAt?: string;
  revoked?: boolean;
}
