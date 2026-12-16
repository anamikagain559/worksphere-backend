import { z } from "zod";
import { TenantRole } from "./membership.interface";

export const inviteMemberZodSchema = z.object({
  email: z.string().email("Valid email is required"),
  name: z.string().min(2).max(60).optional(),
  role: z.nativeEnum(TenantRole).default(TenantRole.MEMBER),
  hourlyRate: z.number().min(0).optional(),
  weeklyCapacityHours: z.number().min(1).max(100).optional(),
});

export const updateMemberRoleZodSchema = z.object({
  role: z.nativeEnum(TenantRole).optional(),
  hourlyRate: z.number().min(0).optional(),
  weeklyCapacityHours: z.number().min(1).max(100).optional(),
  status: z.enum(["ACTIVE", "INVITED", "SUSPENDED"]).optional(),
  projectOverrides: z
    .array(
      z.object({
        projectId: z.string(),
        role: z.nativeEnum(TenantRole),
        canManageBoard: z.boolean().optional(),
        canManageSprints: z.boolean().optional(),
      })
    )
    .optional(),
});
