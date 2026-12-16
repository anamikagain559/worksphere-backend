export enum SubscriptionTier {
  FREE = "FREE",
  GROWTH = "GROWTH",
  ENTERPRISE = "ENTERPRISE",
}

export interface TierQuotaLimits {
  maxMembers: number;
  maxActiveProjects: number;
  maxStorageMB: number;
  webhooksEnabled: boolean;
  guestPortalsEnabled: boolean;
  auditLogRetentionDays: number;
  monthlyPriceUSD: number;
}

export const TIER_QUOTA_MATRIX: Record<SubscriptionTier, TierQuotaLimits> = {
  [SubscriptionTier.FREE]: {
    maxMembers: 5,
    maxActiveProjects: 3,
    maxStorageMB: 500,
    webhooksEnabled: false,
    guestPortalsEnabled: false,
    auditLogRetentionDays: 14,
    monthlyPriceUSD: 0,
  },
  [SubscriptionTier.GROWTH]: {
    maxMembers: 25,
    maxActiveProjects: 20,
    maxStorageMB: 10240,
    webhooksEnabled: true,
    guestPortalsEnabled: true,
    auditLogRetentionDays: 90,
    monthlyPriceUSD: 29,
  },
  [SubscriptionTier.ENTERPRISE]: {
    maxMembers: 500,
    maxActiveProjects: 250,
    maxStorageMB: 102400,
    webhooksEnabled: true,
    guestPortalsEnabled: true,
    auditLogRetentionDays: 365,
    monthlyPriceUSD: 99,
  },
};
