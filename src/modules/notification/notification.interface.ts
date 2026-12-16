import { Types } from "mongoose";

export interface INotification {
  _id?: Types.ObjectId;
  tenantId: Types.ObjectId;
  userId?: Types.ObjectId;
  eventType: string;
  title: string;
  message: string;
  isRead: boolean;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
}

export interface IWebhook {
  _id?: Types.ObjectId;
  tenantId: Types.ObjectId;
  name: string;
  targetUrl: string;
  secret: string;
  events: string[]; // e.g. ["task.created", "task.moved", "sprint.completed"]
  isActive: boolean;
  lastDeliveredAt?: Date;
  lastStatusCode?: number;
  createdBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}
