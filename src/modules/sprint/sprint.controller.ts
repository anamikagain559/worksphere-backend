import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { SprintServices } from "./sprint.service";

const createSprint = catchAsync(async (req: Request, res: Response) => {
  const result = await SprintServices.createSprint(
    req.tenant!.tenantId,
    req.user!.userId,
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Sprint created successfully",
    data: result,
  });
});

const getProjectSprints = catchAsync(async (req: Request, res: Response) => {
  const result = await SprintServices.getProjectSprints(
    req.tenant!.tenantId,
    String(req.params.projectId)
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Project sprints retrieved successfully",
    data: result,
  });
});

const startSprint = catchAsync(async (req: Request, res: Response) => {
  const result = await SprintServices.startSprint(
    req.tenant!.tenantId,
    String(req.params.sprintId),
    req.user!
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Sprint started successfully",
    data: result,
  });
});

const completeSprint = catchAsync(async (req: Request, res: Response) => {
  const result = await SprintServices.completeSprint(
    req.tenant!.tenantId,
    String(req.params.sprintId),
    req.user!
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Sprint completed successfully",
    data: result,
  });
});

const getSprintBurndown = catchAsync(async (req: Request, res: Response) => {
  const result = await SprintServices.getSprintBurndown(
    req.tenant!.tenantId,
    String(req.params.sprintId)
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Sprint burndown retrieved successfully",
    data: result,
  });
});

export const SprintControllers = {
  createSprint,
  getProjectSprints,
  startSprint,
  completeSprint,
  getSprintBurndown,
};
