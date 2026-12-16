import { z } from "zod";
import { SubscriptionTier } from "./tenant.constant";

export const createTenantZodSchema = z.object({
  name: z.string().min(2, "Workspace name must be at least 2 characters").max(80),
  slug: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens")
    .optional(),
  description: z.string().max(300).optional(),
  timezone: z.string().optional(),
  locale: z.string().optional(),
  currency: z.string().optional(),
});

export const updateTenantZodSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  description: z.string().max(300).optional(),
  branding: z
    .object({
      logoUrl: z.string().optional(),
      primaryColor: z.string().optional(),
      accentColor: z.string().optional(),
    })
    .optional(),
  settings: z
    .object({
      timezone: z.string().optional(),
      locale: z.string().optional(),
      dateFormat: z.string().optional(),
      currency: z.string().optional(),
      allowGuestPortals: z.boolean().optional(),
    })
    .optional(),
});

export const updateSubscriptionZodSchema = z.object({
  tier: z.nativeEnum(SubscriptionTier),
});
