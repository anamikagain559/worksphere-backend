import { Types } from "mongoose";

export enum TenantRole {
  WORKSPACE_OWNER = "WORKSPACE_OWNER",
  WORKSPACE_ADMIN = "WORKSPACE_ADMIN",
  PROJECT_MANAGER = "PROJECT_MANAGER",
  MEMBER = "MEMBER",
  GUEST = "GUEST",
}

export const TENANT_ROLE_HIERARCHY: Record<TenantRole, number> = {
  [TenantRole.WORKSPACE_OWNER]: 5,
  [TenantRole.WORKSPACE_ADMIN]: 4,
  [TenantRole.PROJECT_MANAGER]: 3,
  [TenantRole.MEMBER]: 2,
  [TenantRole.GUEST]: 1,
};

export interface IProjectPermissionOverride {
  projectId: Types.ObjectId;
  role: TenantRole;
  canManageBoard?: boolean;
  canManageSprints?: boolean;
}

export interface IMembership {
  _id?: Types.ObjectId;
  tenantId: Types.ObjectId;
  userId: Types.ObjectId;
  role: TenantRole;
  projectOverrides: IProjectPermissionOverride[];
  hourlyRate?: number;
  weeklyCapacityHours: number;
  status: "ACTIVE" | "INVITED" | "SUSPENDED";
  invitedBy?: Types.ObjectId;
  joinedAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
