import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { processDeadlineReminders } from "../../utils/deadlineReminder";
import { sendResponse } from "../../utils/sendResponse";
import { NotificationServices } from "./notification.service";

const getTenantNotifications = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationServices.getTenantNotifications(
    req.tenant!.tenantId,
    req.user!.userId
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Notifications retrieved successfully",
    data: result,
  });
});

const markAllRead = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationServices.markAllRead(
    req.tenant!.tenantId,
    req.user!.userId
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Notifications marked as read",
    data: result,
  });
});

const createWebhook = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationServices.createWebhook(
    req.tenant!.tenantId,
    req.user!,
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Outbound webhook created successfully",
    data: result,
  });
});

const getTenantWebhooks = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationServices.getTenantWebhooks(
    req.tenant!.tenantId
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Outbound webhooks retrieved successfully",
    data: result,
  });
});

const deleteWebhook = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationServices.deleteWebhook(
    req.tenant!.tenantId,
    String(req.params.webhookId),
    req.user!
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Outbound webhook deleted successfully",
    data: result,
  });
});

const triggerDeadlineReminders = catchAsync(
  async (req: Request, res: Response) => {
    const result = await processDeadlineReminders(req.tenant!.tenantId);
    sendResponse(res, {
      statusCode: StatusCodes.OK,
      success: true,
      message: "Deadline reminder scan completed",
      data: result,
    });
  }
);

export const NotificationControllers = {
  getTenantNotifications,
  markAllRead,
  createWebhook,
  getTenantWebhooks,
  deleteWebhook,
  triggerDeadlineReminders,
};
