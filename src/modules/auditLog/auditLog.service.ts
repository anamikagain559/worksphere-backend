import { Types } from "mongoose";
import { AuditAction, IAuditLog } from "./auditLog.interface";
import { AuditLog } from "./auditLog.model";

export interface RecordAuditParams {
  tenantId: string | Types.ObjectId;
  actorId: string | Types.ObjectId;
  actorName: string;
  actorEmail: string;
  action: AuditAction;
  resourceType: string;
  resourceId?: string;
  summary: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

const recordAuditLog = async (params: RecordAuditParams): Promise<IAuditLog> => {
  return AuditLog.create({
    ...params,
    tenantId: new Types.ObjectId(params.tenantId),
    actorId: new Types.ObjectId(params.actorId),
  });
};

const getTenantAuditLogs = async (
  tenantId: string,
  query: Record<string, string>
) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 20;
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { tenantId };
  if (query.action) filter.action = query.action;
  if (query.resourceType) filter.resourceType = query.resourceType;
  if (query.search) {
    filter.$or = [
      { summary: { $regex: query.search, $options: "i" } },
      { actorName: { $regex: query.search, $options: "i" } },
      { actorEmail: { $regex: query.search, $options: "i" } },
    ];
  }

  const [data, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  return {
    data,
    meta: { page, limit, total, totalPage: Math.ceil(total / limit) },
  };
};

export const AuditLogServices = {
  recordAuditLog,
  getTenantAuditLogs,
};
