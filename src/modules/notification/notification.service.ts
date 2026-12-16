import crypto from "crypto";
import { StatusCodes } from "http-status-codes";
import { emitToTenantRoom } from "../../config/socket";
import AppError from "../../errorHelpers/AppError";
import { AuditAction } from "../auditLog/auditLog.interface";
import { AuditLogServices } from "../auditLog/auditLog.service";
import { Notification, Webhook } from "./notification.model";

const dispatchEvent = async (
  tenantId: string,
  eventType: string,
  payload: Record<string, unknown>
) => {
  try {
    const title =
      eventType === "task.created"
        ? `New Task ${payload.issueKey || ""}`
        : eventType === "task.moved"
        ? `Task ${payload.issueKey || ""} Moved`
        : eventType === "task.deadline_reminder"
        ? payload.isOverdue
          ? `Overdue Task: ${payload.issueKey || ""}`
          : `Upcoming Deadline: ${payload.issueKey || ""}`
        : `Workspace Event: ${eventType}`;

    const message =
      eventType === "task.created"
        ? `${payload.actorName || "Someone"} created "${payload.title || "a task"}"`
        : eventType === "task.moved"
        ? `${payload.movedBy || "Someone"} moved ${payload.issueKey} from ${payload.fromStatus} to ${payload.toStatus}`
        : eventType === "task.deadline_reminder"
        ? payload.isOverdue
          ? `Task ${payload.issueKey} ("${payload.title || ""}") is overdue (due ${payload.dueDate})`
          : `Task ${payload.issueKey} ("${payload.title || ""}") is due in ${payload.hoursRemaining}h`
        : JSON.stringify(payload);

    const notification = await Notification.create({
      tenantId,
      userId: payload.assigneeId || undefined,
      eventType,
      title,
      message,
      metadata: payload,
    });

    emitToTenantRoom(tenantId, "notification:new", notification);

    // Trigger active outbound webhooks subscribed to this event
    const webhooks = await Webhook.find({
      tenantId,
      isActive: true,
      events: eventType,
    });

    for (const hook of webhooks) {
      const bodyStr = JSON.stringify({
        event: eventType,
        tenantId,
        timestamp: new Date().toISOString(),
        data: payload,
      });

      const signature = crypto
        .createHmac("sha256", hook.secret)
        .update(bodyStr)
        .digest("hex");

      fetch(hook.targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-WorkSphere-Event": eventType,
          "X-WorkSphere-Signature": signature,
        },
        body: bodyStr,
      })
        .then(async (resp) => {
          hook.lastDeliveredAt = new Date();
          hook.lastStatusCode = resp.status;
          await hook.save();
        })
        .catch(() => {
          // Non-blocking outbound delivery failure
        });
    }
  } catch (error) {
    console.error("[NotificationDispatchError]", error);
  }
};

const getTenantNotifications = async (tenantId: string, userId: string) => {
  return Notification.find({
    tenantId,
    $or: [{ userId }, { userId: { $exists: false } }, { userId: null }],
  })
    .sort({ createdAt: -1 })
    .limit(40);
};

const markAllRead = async (tenantId: string, userId: string) => {
  await Notification.updateMany(
    {
      tenantId,
      isRead: false,
      $or: [{ userId }, { userId: { $exists: false } }, { userId: null }],
    },
    { isRead: true }
  );
  return { marked: true };
};

const createWebhook = async (
  tenantId: string,
  actor: { userId: string; name?: string; email: string },
  payload: { name: string; targetUrl: string; events?: string[] }
) => {
  const secret = `whsec_${crypto.randomBytes(16).toString("hex")}`;
  const webhook = await Webhook.create({
    tenantId,
    name: payload.name,
    targetUrl: payload.targetUrl,
    secret,
    events: payload.events?.length
      ? payload.events
      : [
          "task.created",
          "task.moved",
          "task.deadline_reminder",
          "sprint.completed",
        ],
    createdBy: actor.userId,
  });

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.WEBHOOK_CREATED,
    resourceType: "Webhook",
    resourceId: webhook._id.toString(),
    summary: `Registered outbound webhook "${webhook.name}" (${webhook.targetUrl})`,
  });

  return webhook;
};

const getTenantWebhooks = async (tenantId: string) => {
  return Webhook.find({ tenantId }).sort({ createdAt: -1 });
};

const deleteWebhook = async (
  tenantId: string,
  webhookId: string,
  actor: { userId: string; name?: string; email: string }
) => {
  const webhook = await Webhook.findOneAndDelete({ _id: webhookId, tenantId });
  if (!webhook) {
    throw new AppError(StatusCodes.NOT_FOUND, "Webhook not found");
  }

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.WEBHOOK_DELETED,
    resourceType: "Webhook",
    resourceId: webhookId,
    summary: `Deleted outbound webhook "${webhook.name}"`,
  });

  return { deleted: true };
};

export const NotificationServices = {
  dispatchEvent,
  getTenantNotifications,
  markAllRead,
  createWebhook,
  getTenantWebhooks,
  deleteWebhook,
};
