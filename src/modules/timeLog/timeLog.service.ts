import { StatusCodes } from "http-status-codes";
import AppError from "../../errorHelpers/AppError";
import { generateSimplePdfBuffer } from "../../utils/simplePdf";
import { Membership } from "../membership/membership.model";
import { TimeLog } from "./timeLog.model";

const startTimer = async (
  tenantId: string,
  userId: string,
  payload: {
    projectId: string;
    taskId: string;
    description?: string;
    isBillable: boolean;
  }
) => {
  // Stop any existing running timer for this user in this tenant
  const running = await TimeLog.findOne({ tenantId, userId, isRunning: true });
  if (running) {
    const now = new Date();
    const mins = Math.max(
      1,
      Math.round((now.getTime() - running.startTime.getTime()) / 60000)
    );
    running.endTime = now;
    running.durationMinutes = mins;
    running.isRunning = false;
    running.billableAmount = running.isBillable
      ? Math.round((mins / 60) * running.hourlyRate * 100) / 100
      : 0;
    await running.save();
  }

  const membership = await Membership.findOne({ tenantId, userId });
  const hourlyRate = membership?.hourlyRate ?? 75;

  return TimeLog.create({
    tenantId,
    projectId: payload.projectId,
    taskId: payload.taskId,
    userId,
    description: payload.description || "",
    startTime: new Date(),
    isRunning: true,
    isBillable: payload.isBillable,
    hourlyRate,
    durationMinutes: 0,
    billableAmount: 0,
  });
};

const stopTimer = async (tenantId: string, userId: string, timeLogId: string) => {
  const log = await TimeLog.findOne({
    _id: timeLogId,
    tenantId,
    userId,
    isRunning: true,
  });
  if (!log) {
    throw new AppError(StatusCodes.NOT_FOUND, "No running timer found");
  }

  const now = new Date();
  const mins = Math.max(
    1,
    Math.round((now.getTime() - log.startTime.getTime()) / 60000)
  );
  log.endTime = now;
  log.durationMinutes = mins;
  log.isRunning = false;
  log.billableAmount = log.isBillable
    ? Math.round((mins / 60) * log.hourlyRate * 100) / 100
    : 0;
  await log.save();

  return log;
};

const logManualTime = async (
  tenantId: string,
  userId: string,
  payload: {
    projectId: string;
    taskId: string;
    description?: string;
    durationMinutes: number;
    isBillable: boolean;
    startTime?: string;
  }
) => {
  const membership = await Membership.findOne({ tenantId, userId });
  const hourlyRate = membership?.hourlyRate ?? 75;
  const start = payload.startTime ? new Date(payload.startTime) : new Date();
  const end = new Date(start.getTime() + payload.durationMinutes * 60000);
  const billableAmount = payload.isBillable
    ? Math.round((payload.durationMinutes / 60) * hourlyRate * 100) / 100
    : 0;

  return TimeLog.create({
    tenantId,
    projectId: payload.projectId,
    taskId: payload.taskId,
    userId,
    description: payload.description || "",
    startTime: start,
    endTime: end,
    durationMinutes: payload.durationMinutes,
    isRunning: false,
    isBillable: payload.isBillable,
    hourlyRate,
    billableAmount,
  });
};

const getTimeLogs = async (tenantId: string, query: Record<string, string>) => {
  const filter: Record<string, unknown> = { tenantId };
  if (query.projectId) filter.projectId = query.projectId;
  if (query.taskId) filter.taskId = query.taskId;
  if (query.userId) filter.userId = query.userId;
  if (query.isBillable === "true") filter.isBillable = true;
  if (query.isBillable === "false") filter.isBillable = false;

  const logs = await TimeLog.find(filter)
    .populate("userId", "name email avatar")
    .populate("taskId", "issueKey title")
    .populate("projectId", "name key")
    .sort({ createdAt: -1 });

  const summary = logs.reduce(
    (acc, log) => {
      acc.totalMinutes += log.durationMinutes;
      if (log.isBillable) {
        acc.billableMinutes += log.durationMinutes;
        acc.totalBillableAmount += log.billableAmount;
      } else {
        acc.nonBillableMinutes += log.durationMinutes;
      }
      return acc;
    },
    {
      totalMinutes: 0,
      billableMinutes: 0,
      nonBillableMinutes: 0,
      totalBillableAmount: 0,
    }
  );

  return { logs, summary };
};

const escapeCsvField = (value: unknown): string => {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const exportTimeLogsCsv = async (
  tenantId: string,
  query: Record<string, string>
): Promise<string> => {
  const { logs, summary } = await getTimeLogs(tenantId, query);

  const headers = [
    "Date",
    "Project",
    "Task Key",
    "Task Title",
    "Member",
    "Description",
    "Duration (min)",
    "Hours",
    "Billable",
    "Hourly Rate (USD)",
    "Billable Amount (USD)",
  ];

  const rows = logs.map((log) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const project = log.projectId as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const task = log.taskId as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const user = log.userId as any;
    const hours = (log.durationMinutes / 60).toFixed(2);

    return [
      new Date(log.startTime).toISOString().split("T")[0],
      project?.name || "",
      task?.issueKey || "",
      task?.title || "",
      user?.name || user?.email || "",
      log.description || "",
      log.durationMinutes,
      hours,
      log.isBillable ? "Yes" : "No",
      log.hourlyRate.toFixed(2),
      log.billableAmount.toFixed(2),
    ]
      .map(escapeCsvField)
      .join(",");
  });

  const summaryRow = [
    "TOTAL",
    "",
    "",
    "",
    "",
    `Billable: ${(summary.billableMinutes / 60).toFixed(2)}h | Non-Billable: ${(summary.nonBillableMinutes / 60).toFixed(2)}h`,
    summary.totalMinutes,
    (summary.totalMinutes / 60).toFixed(2),
    "",
    "",
    summary.totalBillableAmount.toFixed(2),
  ]
    .map(escapeCsvField)
    .join(",");

  return [headers.join(","), ...rows, summaryRow].join("\n");
};

const exportTimeLogsPdf = async (
  tenantId: string,
  tenantSlug: string,
  query: Record<string, string>
): Promise<Buffer> => {
  const { logs, summary } = await getTimeLogs(tenantId, query);

  const lines: string[] = [
    "Date       | Project   | Task     | Member          | Hrs  | Bill | Rate   | Amount",
    "-------------------------------------------------------------------------------------------",
  ];

  for (const log of logs) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const project = log.projectId as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const task = log.taskId as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const user = log.userId as any;

    const dateStr = new Date(log.startTime).toISOString().split("T")[0];
    const projStr = String(project?.key || project?.name || "-").slice(0, 9).padEnd(9);
    const taskStr = String(task?.issueKey || "-").slice(0, 8).padEnd(8);
    const userStr = String(user?.name || user?.email || "-").slice(0, 15).padEnd(15);
    const hrsStr = (log.durationMinutes / 60).toFixed(2).padStart(4);
    const billStr = (log.isBillable ? "Yes" : "No").padEnd(4);
    const rateStr = `$${log.hourlyRate.toFixed(0)}`.padStart(6);
    const amtStr = `$${log.billableAmount.toFixed(2)}`.padStart(8);

    lines.push(
      `${dateStr} | ${projStr} | ${taskStr} | ${userStr} | ${hrsStr} | ${billStr} | ${rateStr} | ${amtStr}`
    );
  }

  lines.push("-------------------------------------------------------------------------------------------");
  lines.push(
    `SUMMARY: Total ${(summary.totalMinutes / 60).toFixed(2)}h | Billable ${(summary.billableMinutes / 60).toFixed(2)}h | Non-Billable ${(summary.nonBillableMinutes / 60).toFixed(2)}h | Revenue: $${summary.totalBillableAmount.toFixed(2)}`
  );

  return generateSimplePdfBuffer({
    title: `WorkSphere Financial Timesheet Report (${tenantSlug})`,
    subtitle: `Generated on ${new Date().toISOString()} | Entries: ${logs.length}`,
    lines,
  });
};

export const TimeLogServices = {
  startTimer,
  stopTimer,
  logManualTime,
  getTimeLogs,
  exportTimeLogsCsv,
  exportTimeLogsPdf,
};
