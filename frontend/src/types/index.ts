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
  clickTracking: boolean;
}

export interface ClickEvent {
  id: string;
  linkId: string;
  timestamp: string;
  country: string;
  device: "mobile" | "desktop" | "tablet";
  referrer: string;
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
  change: number;
}

export interface AnalyticsSummary {
  totalClicks: number;
  uniqueVisitors: number;
  clickThroughRate: number;
  clicksOverTime: ClicksOverTimePoint[];
  deviceBreakdown: DeviceBreakdownPoint[];
  countriesBreakdown: CountryBreakdownPoint[];
  topReferrers: ReferrerBreakdownPoint[];
}

export interface CustomDomain {
  id: string;
  domainName: string;
  verified: boolean;
}

export interface ApiKeyItem {
  id: string;
  label: string;
  maskedKey: string;
  rawKey?: string;
  createdTime: string;
}
