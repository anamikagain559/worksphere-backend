import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { TimeLogServices } from "./timeLog.service";

const startTimer = catchAsync(async (req: Request, res: Response) => {
  const result = await TimeLogServices.startTimer(
    req.tenant!.tenantId,
    req.user!.userId,
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Task session timer started",
    data: result,
  });
});

const stopTimer = catchAsync(async (req: Request, res: Response) => {
  const result = await TimeLogServices.stopTimer(
    req.tenant!.tenantId,
    req.user!.userId,
    String(req.params.timeLogId)
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Task session timer stopped and logged",
    data: result,
  });
});

const logManualTime = catchAsync(async (req: Request, res: Response) => {
  const result = await TimeLogServices.logManualTime(
    req.tenant!.tenantId,
    req.user!.userId,
    req.body
  );
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Manual time entry recorded",
    data: result,
  });
});

const getTimeLogs = catchAsync(async (req: Request, res: Response) => {
  const result = await TimeLogServices.getTimeLogs(
    req.tenant!.tenantId,
    req.query as Record<string, string>
  );
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Time logs retrieved successfully",
    data: result,
  });
});

const exportTimeLogsCsv = catchAsync(async (req: Request, res: Response) => {
  const csv = await TimeLogServices.exportTimeLogsCsv(
    req.tenant!.tenantId,
    req.query as Record<string, string>
  );
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="worksphere-timesheet-${req.tenant!.tenantSlug}.csv"`
  );
  res.status(StatusCodes.OK).send(csv);
});

const exportTimeLogsPdf = catchAsync(async (req: Request, res: Response) => {
  const pdfBuffer = await TimeLogServices.exportTimeLogsPdf(
    req.tenant!.tenantId,
    req.tenant!.tenantSlug,
    req.query as Record<string, string>
  );
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="worksphere-timesheet-${req.tenant!.tenantSlug}.pdf"`
  );
  res.status(StatusCodes.OK).send(pdfBuffer);
});

export const TimeLogControllers = {
  startTimer,
  stopTimer,
  logManualTime,
  getTimeLogs,
  exportTimeLogsCsv,
  exportTimeLogsPdf,
};
