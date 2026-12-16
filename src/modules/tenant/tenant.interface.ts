import { Types } from "mongoose";
import { SubscriptionTier } from "./tenant.constant";

export interface ITenantBranding {
  logoUrl?: string;
  primaryColor: string;
  accentColor: string;
}

export interface ITenantSettings {
  timezone: string;
  locale: string;
  dateFormat: string;
  currency: string;
  allowGuestPortals: boolean;
}

export interface ITenantQuotas {
  maxMembers: number;
  maxActiveProjects: number;
  maxStorageMB: number;
  usedStorageMB: number;
}

export interface ITenant {
  _id?: Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  ownerId: Types.ObjectId;
  branding: ITenantBranding;
  settings: ITenantSettings;
  subscriptionTier: SubscriptionTier;
  subscriptionStatus: "ACTIVE" | "PAST_DUE" | "CANCELED" | "TRIALING";
  quotas: ITenantQuotas;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
