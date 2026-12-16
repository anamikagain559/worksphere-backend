import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { TaskServices } from "./task.service";

const createTask = catchAsync(async (req: Request, res: Response) => {
  const result = await TaskServices.createTask(
    req.tenant!.tenantId,
    req.user!,
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Task created successfully",
    data: result,
  });
});

const getProjectTasks = catchAsync(async (req: Request, res: Response) => {
  const result = await TaskServices.getProjectTasks(
    req.tenant!.tenantId,
    String(req.params.projectId),
    req.query as Record<string, string>
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Project tasks retrieved successfully",
    data: result,
  });
});

const updateTask = catchAsync(async (req: Request, res: Response) => {
  const result = await TaskServices.updateTask(
    req.tenant!.tenantId,
    String(req.params.taskId),
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Task updated successfully",
    data: result,
  });
});

const moveTask = catchAsync(async (req: Request, res: Response) => {
  const result = await TaskServices.moveTask(
    req.tenant!.tenantId,
    String(req.params.taskId),
    req.user!,
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Task moved successfully",
    data: result,
  });
});

const addComment = catchAsync(async (req: Request, res: Response) => {
  const result = await TaskServices.addComment(
    req.tenant!.tenantId,
    String(req.params.taskId),
    req.user!,
    req.body.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Comment added successfully",
    data: result,
  });
});

const deleteTask = catchAsync(async (req: Request, res: Response) => {
  const result = await TaskServices.deleteTask(
    req.tenant!.tenantId,
    String(req.params.taskId),
    req.user!
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Task deleted successfully",
    data: result,
  });
});

export const TaskControllers = {
  createTask,
  getProjectTasks,
  updateTask,
  moveTask,
  addComment,
  deleteTask,
};
