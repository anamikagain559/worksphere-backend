import { model, Schema } from "mongoose";
import { INotification, IWebhook } from "./notification.interface";

const notificationSchema = new Schema<INotification>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    eventType: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

const webhookSchema = new Schema<IWebhook>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    targetUrl: { type: String, required: true, trim: true },
    secret: { type: String, required: true },
    events: {
      type: [String],
      default: ["task.created", "task.moved", "sprint.completed"],
    },
    isActive: { type: Boolean, default: true },
    lastDeliveredAt: { type: Date },
    lastStatusCode: { type: Number },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Notification = model<INotification>(
  "Notification",
  notificationSchema
);
export const Webhook = model<IWebhook>("Webhook", webhookSchema);
