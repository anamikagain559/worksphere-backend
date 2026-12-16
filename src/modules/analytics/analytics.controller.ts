import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { AnalyticsServices } from "./analytics.service";

const getExecutiveAnalytics = catchAsync(async (req: Request, res: Response) => {
  const result = await AnalyticsServices.getExecutiveAnalytics(
    req.tenant!.tenantId
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Executive analytics retrieved successfully",
    data: result,
  });
});

export const AnalyticsControllers = {
  getExecutiveAnalytics,
};
