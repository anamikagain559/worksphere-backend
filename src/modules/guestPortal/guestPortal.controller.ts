import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { GuestPortalServices } from "./guestPortal.service";

const createPortal = catchAsync(async (req: Request, res: Response) => {
  const result = await GuestPortalServices.createPortal(
    req.tenant!.tenantId,
    req.user!,
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Client guest portal created successfully",
    data: result,
  });
});

const getTenantPortals = catchAsync(async (req: Request, res: Response) => {
  const result = await GuestPortalServices.getTenantPortals(req.tenant!.tenantId);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Guest portals retrieved successfully",
    data: result,
  });
});

const revokePortal = catchAsync(async (req: Request, res: Response) => {
  const result = await GuestPortalServices.revokePortal(
    req.tenant!.tenantId,
    String(req.params.portalId),
    req.user!
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Guest portal revoked successfully",
    data: result,
  });
});

const getPublicPortalData = catchAsync(async (req: Request, res: Response) => {
  const result = await GuestPortalServices.getPublicPortalData(String(req.params.token));
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Client portal data retrieved successfully",
    data: result,
  });
});

const addClientComment = catchAsync(async (req: Request, res: Response) => {
  const result = await GuestPortalServices.addClientComment(
    String(req.params.token),
    String(req.params.taskId),
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Client feedback posted successfully",
    data: result,
  });
});

export const GuestPortalControllers = {
  createPortal,
  getTenantPortals,
  revokePortal,
  getPublicPortalData,
  addClientComment,
};
