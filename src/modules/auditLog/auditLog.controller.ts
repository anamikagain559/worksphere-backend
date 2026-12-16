import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { AuditLogServices } from "./auditLog.service";

const getTenantAuditLogs = catchAsync(async (req: Request, res: Response) => {
  const result = await AuditLogServices.getTenantAuditLogs(
    req.tenant!.tenantId,
    req.query as Record<string, string>
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Immutable tenant audit logs retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

export const AuditLogControllers = {
  getTenantAuditLogs,
};
