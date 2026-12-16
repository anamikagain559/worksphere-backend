import { Notification } from "../modules/notification/notification.model";
import { NotificationServices } from "../modules/notification/notification.service";
import { Task } from "../modules/task/task.model";

const REMINDER_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
const SCHEDULER_INTERVAL_MS = 60 * 60 * 1000; // Check every 1 hour

let reminderTimer: NodeJS.Timeout | null = null;

/**
 * Scans open tasks with due dates within the next 24 hours (or already overdue),
 * deduplicates against reminders sent in the last 24 hours, and dispatches
 * `task.deadline_reminder` notifications + outbound webhooks.
 */
export const processDeadlineReminders = async (
  tenantId?: string
): Promise<{ checked: number; sent: number }> => {
  const now = new Date();
  const upcomingCutoff = new Date(now.getTime() + REMINDER_WINDOW_MS);
  const dedupeSince = new Date(now.getTime() - REMINDER_WINDOW_MS);

  const filter: Record<string, unknown> = {
    status: { $ne: "DONE" },
    dueDate: { $lte: upcomingCutoff, $ne: null },
  };
  if (tenantId) {
    filter.tenantId = tenantId;
  }

  const dueTasks = await Task.find(filter).select(
    "_id tenantId projectId issueKey title status dueDate assigneeId"
  );

  let sent = 0;

  for (const task of dueTasks) {
    const alreadySent = await Notification.exists({
      tenantId: task.tenantId,
      eventType: "task.deadline_reminder",
      "metadata.taskId": task._id.toString(),
      createdAt: { $gte: dedupeSince },
    });

    if (alreadySent) continue;

    const dueDate = new Date(task.dueDate!);
    const isOverdue = dueDate.getTime() < now.getTime();
    const hoursRemaining = Math.round(
      (dueDate.getTime() - now.getTime()) / (60 * 60 * 1000)
    );

    await NotificationServices.dispatchEvent(
      task.tenantId.toString(),
      "task.deadline_reminder",
      {
        taskId: task._id.toString(),
        projectId: task.projectId.toString(),
        issueKey: task.issueKey,
        title: task.title,
        status: task.status,
        dueDate: dueDate.toISOString(),
        isOverdue,
        hoursRemaining,
        assigneeId: task.assigneeId?.toString(),
      }
    );

    sent += 1;
  }

  return { checked: dueTasks.length, sent };
};

export const startDeadlineReminderScheduler = () => {
  if (reminderTimer) return;

  // Run an initial check shortly after server boot
  setTimeout(() => {
    processDeadlineReminders().catch((err) =>
      console.error("[DeadlineReminder] Initial check failed:", err)
    );
  }, 15_000);

  reminderTimer = setInterval(() => {
    processDeadlineReminders().catch((err) =>
      console.error("[DeadlineReminder] Scheduled check failed:", err)
    );
  }, SCHEDULER_INTERVAL_MS);

  console.log("[Scheduler] Automated deadline reminder job started (hourly)");
};

export const stopDeadlineReminderScheduler = () => {
  if (reminderTimer) {
    clearInterval(reminderTimer);
    reminderTimer = null;
  }
};
