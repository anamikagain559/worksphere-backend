import { Types } from "mongoose";

export enum AuditAction {
  WORKSPACE_CREATED = "WORKSPACE_CREATED",
  WORKSPACE_UPDATED = "WORKSPACE_UPDATED",
  SUBSCRIPTION_CHANGED = "SUBSCRIPTION_CHANGED",
  MEMBER_INVITED = "MEMBER_INVITED",
  MEMBER_ROLE_UPDATED = "MEMBER_ROLE_UPDATED",
  MEMBER_REMOVED = "MEMBER_REMOVED",
  PROJECT_CREATED = "PROJECT_CREATED",
  PROJECT_UPDATED = "PROJECT_UPDATED",
  PROJECT_DELETED = "PROJECT_DELETED",
  SPRINT_STARTED = "SPRINT_STARTED",
  SPRINT_COMPLETED = "SPRINT_COMPLETED",
  TASK_CREATED = "TASK_CREATED",
  TASK_MOVED = "TASK_MOVED",
  TASK_DELETED = "TASK_DELETED",
  GUEST_PORTAL_CREATED = "GUEST_PORTAL_CREATED",
  GUEST_PORTAL_REVOKED = "GUEST_PORTAL_REVOKED",
  WEBHOOK_CREATED = "WEBHOOK_CREATED",
  WEBHOOK_DELETED = "WEBHOOK_DELETED",
}

export interface IAuditLog {
  _id?: Types.ObjectId;
  tenantId: Types.ObjectId;
  actorId: Types.ObjectId;
  actorName: string;
  actorEmail: string;
  action: AuditAction;
  resourceType: string;
  resourceId?: string;
  summary: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  createdAt?: Date;
}
