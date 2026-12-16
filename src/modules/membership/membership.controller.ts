import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { MembershipServices } from "./membership.service";

const getTenantMembers = catchAsync(async (req: Request, res: Response) => {
  const result = await MembershipServices.getTenantMembers(req.tenant!.tenantId);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Workspace members retrieved successfully",
    data: result,
  });
});

const inviteMember = catchAsync(async (req: Request, res: Response) => {
  const result = await MembershipServices.inviteMember(
    req.tenant!.tenantId,
    req.user!,
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Member added to workspace successfully",
    data: result,
  });
});

const updateMember = catchAsync(async (req: Request, res: Response) => {
  const result = await MembershipServices.updateMember(
    req.tenant!.tenantId,
    String(req.params.membershipId),
    req.user!,
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Member role and settings updated successfully",
    data: result,
  });
});

const removeMember = catchAsync(async (req: Request, res: Response) => {
  const result = await MembershipServices.removeMember(
    req.tenant!.tenantId,
    String(req.params.membershipId),
    req.user!
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Member removed from workspace",
    data: result,
  });
});

export const MembershipControllers = {
  getTenantMembers,
  inviteMember,
  updateMember,
  removeMember,
};
