import bcryptjs from "bcryptjs";
import { StatusCodes } from "http-status-codes";
import { Types } from "mongoose";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import { AuditAction } from "../auditLog/auditLog.interface";
import { AuditLogServices } from "../auditLog/auditLog.service";
import { Tenant } from "../tenant/tenant.model";
import { User } from "../user/user.model";
import { TenantRole } from "./membership.interface";
import { Membership } from "./membership.model";

const getTenantMembers = async (tenantId: string) => {
  return Membership.find({ tenantId })
    .populate("userId", "name email avatar jobTitle timezone lastActiveAt")
    .sort({ createdAt: -1 });
};

const inviteMember = async (
  tenantId: string,
  actor: { userId: string; name?: string; email: string },
  payload: {
    email: string;
    name?: string;
    role: TenantRole;
    hourlyRate?: number;
    weeklyCapacityHours?: number;
  }
) => {
  const tenant = await Tenant.findById(tenantId);
  if (!tenant) {
    throw new AppError(StatusCodes.NOT_FOUND, "Workspace not found");
  }

  // F-08 Quota Enforcement: Member seat limit
  const activeCount = await Membership.countDocuments({
    tenantId,
    status: { $ne: "SUSPENDED" },
  });
  if (activeCount >= tenant.quotas.maxMembers) {
    throw new AppError(
      StatusCodes.PAYMENT_REQUIRED,
      `Member seat quota reached (${tenant.quotas.maxMembers} seats on ${tenant.subscriptionTier} plan). Upgrade your plan to invite more members.`
    );
  }

  let user = await User.findOne({ email: payload.email.toLowerCase() });
  if (!user) {
    const tempPassword = await bcryptjs.hash(
      "WorkSphere@123",
      Number(envVars.BCRYPT_SALT_ROUND)
    );
    user = await User.create({
      name: payload.name || payload.email.split("@")[0],
      email: payload.email.toLowerCase(),
      password: tempPassword,
    });
  }

  const existingMembership = await Membership.findOne({
    tenantId,
    userId: user._id,
  });
  if (existingMembership) {
    throw new AppError(
      StatusCodes.CONFLICT,
      "User is already a member of this workspace"
    );
  }

  const membership = await Membership.create({
    tenantId,
    userId: user._id,
    role: payload.role,
    hourlyRate: payload.hourlyRate ?? 75,
    weeklyCapacityHours: payload.weeklyCapacityHours ?? 40,
    invitedBy: actor.userId,
    status: "ACTIVE",
  });

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.MEMBER_INVITED,
    resourceType: "Membership",
    resourceId: membership._id.toString(),
    summary: `Added ${user.email} to workspace with role ${payload.role}`,
    metadata: { email: user.email, role: payload.role },
  });

  return membership.populate("userId", "name email avatar jobTitle");
};

const updateMember = async (
  tenantId: string,
  membershipId: string,
  actor: { userId: string; name?: string; email: string },
  payload: {
    role?: TenantRole;
    hourlyRate?: number;
    weeklyCapacityHours?: number;
    status?: "ACTIVE" | "INVITED" | "SUSPENDED";
    projectOverrides?: Array<{
      projectId: string;
      role: TenantRole;
      canManageBoard?: boolean;
      canManageSprints?: boolean;
    }>;
  }
) => {
  const membership = await Membership.findOne({ _id: membershipId, tenantId });
  if (!membership) {
    throw new AppError(StatusCodes.NOT_FOUND, "Membership not found in this workspace");
  }

  if (
    membership.role === TenantRole.WORKSPACE_OWNER &&
    payload.role &&
    payload.role !== TenantRole.WORKSPACE_OWNER
  ) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Cannot demote the Workspace Owner directly"
    );
  }

  const previousRole = membership.role;
  if (payload.role) membership.role = payload.role;
  if (payload.hourlyRate !== undefined) membership.hourlyRate = payload.hourlyRate;
  if (payload.weeklyCapacityHours !== undefined) {
    membership.weeklyCapacityHours = payload.weeklyCapacityHours;
  }
  if (payload.status) membership.status = payload.status;
  if (payload.projectOverrides) {
    membership.projectOverrides = payload.projectOverrides.map((ov) => ({
      ...ov,
      projectId: new Types.ObjectId(ov.projectId),
    }));
  }

  await membership.save();

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.MEMBER_ROLE_UPDATED,
    resourceType: "Membership",
    resourceId: membershipId,
    summary: `Updated member permissions (${previousRole} -> ${membership.role})`,
    metadata: { previousRole, newRole: membership.role, status: membership.status },
  });

  return membership.populate("userId", "name email avatar jobTitle");
};

const removeMember = async (
  tenantId: string,
  membershipId: string,
  actor: { userId: string; name?: string; email: string }
) => {
  const membership = await Membership.findOne({ _id: membershipId, tenantId });
  if (!membership) {
    throw new AppError(StatusCodes.NOT_FOUND, "Membership not found");
  }
  if (membership.role === TenantRole.WORKSPACE_OWNER) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Cannot remove the Workspace Owner");
  }

  await Membership.deleteOne({ _id: membershipId, tenantId });

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.MEMBER_REMOVED,
    resourceType: "Membership",
    resourceId: membershipId,
    summary: `Removed member ${membership.userId.toString()} from workspace`,
  });

  return { removed: true };
};

export const MembershipServices = {
  getTenantMembers,
  inviteMember,
  updateMember,
  removeMember,
};
