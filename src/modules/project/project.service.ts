import { StatusCodes } from "http-status-codes";
import AppError from "../../errorHelpers/AppError";
import { AuditAction } from "../auditLog/auditLog.interface";
import { AuditLogServices } from "../auditLog/auditLog.service";
import { Tenant } from "../tenant/tenant.model";
import { DEFAULT_BOARD_COLUMNS, IProject } from "./project.interface";
import { Project } from "./project.model";

const createProject = async (
  tenantId: string,
  actor: { userId: string; name?: string; email: string },
  payload: Partial<IProject>
) => {
  const tenant = await Tenant.findById(tenantId);
  if (!tenant) {
    throw new AppError(StatusCodes.NOT_FOUND, "Workspace not found");
  }

  // F-08 Quota Enforcement: Active projects threshold
  const activeProjects = await Project.countDocuments({
    tenantId,
    status: { $ne: "ARCHIVED" },
  });
  if (activeProjects >= tenant.quotas.maxActiveProjects) {
    throw new AppError(
      StatusCodes.PAYMENT_REQUIRED,
      `Active project quota reached (${tenant.quotas.maxActiveProjects} projects on ${tenant.subscriptionTier} plan). Archive an old project or upgrade your subscription.`
    );
  }

  const project = await Project.create({
    ...payload,
    tenantId,
    key: (payload.key || "PRJ").toUpperCase(),
    columns: payload.columns?.length ? payload.columns : DEFAULT_BOARD_COLUMNS,
    leadId: payload.leadId || actor.userId,
    createdBy: actor.userId,
  });

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.PROJECT_CREATED,
    resourceType: "Project",
    resourceId: project._id.toString(),
    summary: `Created project "${project.name}" (${project.key})`,
  });

  return project;
};

const getTenantProjects = async (
  tenantId: string,
  query: Record<string, string>
) => {
  const filter: Record<string, unknown> = { tenantId };
  if (query.status) filter.status = query.status;
  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: "i" } },
      { key: { $regex: query.search, $options: "i" } },
    ];
  }

  return Project.find(filter)
    .populate("leadId", "name email avatar")
    .sort({ createdAt: -1 });
};

const getProjectById = async (tenantId: string, projectId: string) => {
  const project = await Project.findOne({ _id: projectId, tenantId }).populate(
    "leadId",
    "name email avatar"
  );
  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found in this workspace");
  }
  return project;
};

const updateProject = async (
  tenantId: string,
  projectId: string,
  actor: { userId: string; name?: string; email: string },
  payload: Partial<IProject>
) => {
  const project = await Project.findOneAndUpdate(
    { _id: projectId, tenantId },
    payload,
    { new: true, runValidators: true }
  );

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found in this workspace");
  }

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.PROJECT_UPDATED,
    resourceType: "Project",
    resourceId: projectId,
    summary: `Updated project "${project.name}"`,
    metadata: payload as Record<string, unknown>,
  });

  return project;
};

const deleteProject = async (
  tenantId: string,
  projectId: string,
  actor: { userId: string; name?: string; email: string }
) => {
  const project = await Project.findOneAndDelete({ _id: projectId, tenantId });
  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found in this workspace");
  }

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.PROJECT_DELETED,
    resourceType: "Project",
    resourceId: projectId,
    summary: `Deleted project "${project.name}" (${project.key})`,
  });

  return { deleted: true };
};

export const ProjectServices = {
  createProject,
  getTenantProjects,
  getProjectById,
  updateProject,
  deleteProject,
};
