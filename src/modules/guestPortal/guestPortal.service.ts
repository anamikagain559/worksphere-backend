import crypto from "crypto";
import { StatusCodes } from "http-status-codes";
import { Types } from "mongoose";
import AppError from "../../errorHelpers/AppError";
import { AuditAction } from "../auditLog/auditLog.interface";
import { AuditLogServices } from "../auditLog/auditLog.service";
import { Project } from "../project/project.model";
import { Task } from "../task/task.model";
import { Tenant } from "../tenant/tenant.model";
import { GuestPortalAccessMode } from "./guestPortal.interface";
import { GuestPortal } from "./guestPortal.model";

const createPortal = async (
  tenantId: string,
  actor: { userId: string; name?: string; email: string },
  payload: {
    projectId: string;
    title: string;
    clientName: string;
    clientEmail?: string;
    accessMode?: GuestPortalAccessMode;
    expiresAt?: string;
  }
) => {
  const project = await Project.findOne({ _id: payload.projectId, tenantId });
  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found in workspace");
  }

  const token = crypto.randomBytes(20).toString("hex");
  const portal = await GuestPortal.create({
    tenantId,
    projectId: project._id,
    title: payload.title,
    clientName: payload.clientName,
    clientEmail: payload.clientEmail,
    token,
    accessMode: payload.accessMode || GuestPortalAccessMode.COMMENT_ONLY,
    expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : undefined,
    createdBy: actor.userId,
  });

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.GUEST_PORTAL_CREATED,
    resourceType: "GuestPortal",
    resourceId: portal._id.toString(),
    summary: `Created client guest portal "${portal.title}" for ${portal.clientName}`,
  });

  return portal.populate("projectId", "name key status");
};

const getTenantPortals = async (tenantId: string) => {
  return GuestPortal.find({ tenantId })
    .populate("projectId", "name key status")
    .sort({ createdAt: -1 });
};

const revokePortal = async (
  tenantId: string,
  portalId: string,
  actor: { userId: string; name?: string; email: string }
) => {
  const portal = await GuestPortal.findOneAndUpdate(
    { _id: portalId, tenantId },
    { isActive: false },
    { new: true }
  );
  if (!portal) {
    throw new AppError(StatusCodes.NOT_FOUND, "Guest portal not found");
  }

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.GUEST_PORTAL_REVOKED,
    resourceType: "GuestPortal",
    resourceId: portalId,
    summary: `Revoked client guest portal "${portal.title}"`,
  });

  return portal;
};

const getPublicPortalData = async (token: string) => {
  const portal = await GuestPortal.findOne({ token, isActive: true });
  if (!portal) {
    throw new AppError(StatusCodes.NOT_FOUND, "Guest portal link is invalid or revoked");
  }
  if (portal.expiresAt && portal.expiresAt < new Date()) {
    throw new AppError(StatusCodes.GONE, "This guest portal link has expired");
  }

  const [tenant, project, tasks] = await Promise.all([
    Tenant.findById(portal.tenantId).select("name slug branding"),
    Project.findById(portal.projectId).select(
      "name key description status columns startDate targetEndDate"
    ),
    Task.find({
      tenantId: portal.tenantId,
      projectId: portal.projectId,
      isClientVisible: true,
    })
      .select("issueKey title description type status priority storyPoints dueDate comments")
      .sort({ status: 1, order: 1 }),
  ]);

  return {
    portal: {
      title: portal.title,
      clientName: portal.clientName,
      accessMode: portal.accessMode,
      expiresAt: portal.expiresAt,
    },
    tenant,
    project,
    deliverables: tasks,
  };
};

const addClientComment = async (
  token: string,
  taskId: string,
  payload: { authorName?: string; body: string }
) => {
  const portal = await GuestPortal.findOne({ token, isActive: true });
  if (!portal) {
    throw new AppError(StatusCodes.NOT_FOUND, "Guest portal link is invalid");
  }
  if (portal.accessMode !== GuestPortalAccessMode.COMMENT_ONLY) {
    throw new AppError(
      StatusCodes.FORBIDDEN,
      "This guest portal is configured as read-only"
    );
  }

  const task = await Task.findOne({
    _id: taskId,
    tenantId: portal.tenantId,
    projectId: portal.projectId,
    isClientVisible: true,
  });
  if (!task) {
    throw new AppError(StatusCodes.NOT_FOUND, "Deliverable not found");
  }

  task.comments.push({
    authorId: new Types.ObjectId(portal.createdBy),
    authorName: `${payload.authorName || portal.clientName} (Client)`,
    body: payload.body,
    mentions: [],
    isClientComment: true,
    createdAt: new Date(),
  });
  await task.save();

  return task.comments[task.comments.length - 1];
};

export const GuestPortalServices = {
  createPortal,
  getTenantPortals,
  revokePortal,
  getPublicPortalData,
  addClientComment,
};
