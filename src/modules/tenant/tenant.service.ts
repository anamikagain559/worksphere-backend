import { StatusCodes } from "http-status-codes";
import AppError from "../../errorHelpers/AppError";
import { AuditAction } from "../auditLog/auditLog.interface";
import { AuditLogServices } from "../auditLog/auditLog.service";
import { TenantRole } from "../membership/membership.interface";
import { Membership } from "../membership/membership.model";
import { Project } from "../project/project.model";
import { SubscriptionTier, TIER_QUOTA_MATRIX } from "./tenant.constant";
import { ITenant } from "./tenant.interface";
import { Tenant } from "./tenant.model";

const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const createTenant = async (
  user: { userId: string; name?: string; email: string },
  payload: {
    name: string;
    slug?: string;
    description?: string;
    timezone?: string;
    locale?: string;
    currency?: string;
  }
) => {
  const baseSlug = slugify(payload.slug || payload.name);
  let slug = baseSlug || `ws-${Date.now()}`;
  const existing = await Tenant.findOne({ slug });
  if (existing) {
    slug = `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const freeQuotas = TIER_QUOTA_MATRIX[SubscriptionTier.FREE];
  const tenant = await Tenant.create({
    name: payload.name,
    slug,
    description: payload.description || "",
    ownerId: user.userId,
    settings: {
      timezone: payload.timezone || "UTC",
      locale: payload.locale || "en-US",
      dateFormat: "YYYY-MM-DD",
      currency: payload.currency || "USD",
      allowGuestPortals: true,
    },
    subscriptionTier: SubscriptionTier.FREE,
    subscriptionStatus: "ACTIVE",
    quotas: {
      maxMembers: freeQuotas.maxMembers,
      maxActiveProjects: freeQuotas.maxActiveProjects,
      maxStorageMB: freeQuotas.maxStorageMB,
      usedStorageMB: 0,
    },
  });

  await Membership.create({
    tenantId: tenant._id,
    userId: user.userId,
    role: TenantRole.WORKSPACE_OWNER,
    status: "ACTIVE",
  });

  await AuditLogServices.recordAuditLog({
    tenantId: tenant._id,
    actorId: user.userId,
    actorName: user.name || user.email,
    actorEmail: user.email,
    action: AuditAction.WORKSPACE_CREATED,
    resourceType: "Tenant",
    resourceId: tenant._id.toString(),
    summary: `Created workspace "${tenant.name}" (${tenant.slug})`,
  });

  return tenant;
};

const getMyTenants = async (userId: string) => {
  const memberships = await Membership.find({ userId, status: "ACTIVE" })
    .populate("tenantId")
    .sort({ createdAt: -1 });

  return memberships
    .filter((m) => m.tenantId)
    .map((m) => ({
      membershipId: m._id,
      role: m.role,
      tenant: m.tenantId,
    }));
};

const getTenantOverview = async (tenantId: string) => {
  const tenant = await Tenant.findById(tenantId);
  if (!tenant) {
    throw new AppError(StatusCodes.NOT_FOUND, "Workspace not found");
  }

  const [memberCount, activeProjectCount] = await Promise.all([
    Membership.countDocuments({ tenantId, status: "ACTIVE" }),
    Project.countDocuments({ tenantId, status: { $ne: "ARCHIVED" } }),
  ]);

  const tierLimits = TIER_QUOTA_MATRIX[tenant.subscriptionTier];

  return {
    tenant,
    usage: {
      members: memberCount,
      maxMembers: tenant.quotas.maxMembers,
      activeProjects: activeProjectCount,
      maxActiveProjects: tenant.quotas.maxActiveProjects,
      usedStorageMB: tenant.quotas.usedStorageMB,
      maxStorageMB: tenant.quotas.maxStorageMB,
    },
    tierLimits,
    availablePlans: TIER_QUOTA_MATRIX,
  };
};

const updateTenant = async (
  tenantId: string,
  actor: { userId: string; name?: string; email: string },
  payload: Partial<ITenant>
) => {
  const existing = await Tenant.findById(tenantId);
  if (!existing) {
    throw new AppError(StatusCodes.NOT_FOUND, "Workspace not found");
  }

  if (payload.name) existing.name = payload.name;
  if (payload.description !== undefined) existing.description = payload.description;
  if (payload.branding) {
    existing.branding = { ...existing.branding, ...payload.branding };
  }
  if (payload.settings) {
    existing.settings = { ...existing.settings, ...payload.settings };
  }

  await existing.save();

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.WORKSPACE_UPDATED,
    resourceType: "Tenant",
    resourceId: tenantId,
    summary: `Updated workspace settings/branding for "${existing.name}"`,
    metadata: payload as Record<string, unknown>,
  });

  return existing;
};

const updateSubscriptionTier = async (
  tenantId: string,
  actor: { userId: string; name?: string; email: string },
  tier: SubscriptionTier
) => {
  const tenant = await Tenant.findById(tenantId);
  if (!tenant) {
    throw new AppError(StatusCodes.NOT_FOUND, "Workspace not found");
  }

  const previousTier = tenant.subscriptionTier;
  const newLimits = TIER_QUOTA_MATRIX[tier];

  tenant.subscriptionTier = tier;
  tenant.subscriptionStatus = "ACTIVE";
  tenant.quotas.maxMembers = newLimits.maxMembers;
  tenant.quotas.maxActiveProjects = newLimits.maxActiveProjects;
  tenant.quotas.maxStorageMB = newLimits.maxStorageMB;

  await tenant.save();

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.SUBSCRIPTION_CHANGED,
    resourceType: "Subscription",
    resourceId: tenantId,
    summary: `Changed subscription tier from ${previousTier} to ${tier}`,
    metadata: { previousTier, newTier: tier, quotas: tenant.quotas },
  });

  return tenant;
};

export const TenantServices = {
  createTenant,
  getMyTenants,
  getTenantOverview,
  updateTenant,
  updateSubscriptionTier,
};
