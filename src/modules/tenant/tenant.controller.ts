import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { TenantServices } from "./tenant.service";

const createTenant = catchAsync(async (req: Request, res: Response) => {
  const result = await TenantServices.createTenant(req.user!, req.body);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Workspace created successfully",
    data: result,
  });
});

const getMyTenants = catchAsync(async (req: Request, res: Response) => {
  const result = await TenantServices.getMyTenants(req.user!.userId);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Workspaces retrieved successfully",
    data: result,
  });
});

const getTenantOverview = catchAsync(async (req: Request, res: Response) => {
  const result = await TenantServices.getTenantOverview(req.tenant!.tenantId);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Workspace overview retrieved successfully",
    data: result,
  });
});

const updateTenant = catchAsync(async (req: Request, res: Response) => {
  const result = await TenantServices.updateTenant(
    req.tenant!.tenantId,
    req.user!,
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Workspace updated successfully",
    data: result,
  });
});

const updateSubscriptionTier = catchAsync(async (req: Request, res: Response) => {
  const result = await TenantServices.updateSubscriptionTier(
    req.tenant!.tenantId,
    req.user!,
    req.body.tier
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Subscription tier updated successfully",
    data: result,
  });
});

export const TenantControllers = {
  createTenant,
  getMyTenants,
  getTenantOverview,
  updateTenant,
  updateSubscriptionTier,
};
