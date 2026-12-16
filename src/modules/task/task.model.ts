import { model, Schema } from "mongoose";
import { ITask, TaskPriority, TaskType } from "./task.interface";

const commentSchema = new Schema(
  {
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    authorName: { type: String, required: true },
    body: { type: String, required: true },
    mentions: { type: [String], default: [] },
    isClientComment: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const taskSchema = new Schema<ITask>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    sprintId: { type: Schema.Types.ObjectId, ref: "Sprint", index: true },
    parentId: { type: Schema.Types.ObjectId, ref: "Task", index: true },
    issueKey: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    type: {
      type: String,
      enum: Object.values(TaskType),
      default: TaskType.TASK,
    },
    status: { type: String, default: "BACKLOG", uppercase: true },
    priority: {
      type: String,
      enum: Object.values(TaskPriority),
      default: TaskPriority.MEDIUM,
    },
    storyPoints: { type: Number, default: 0, min: 0 },
    order: { type: Number, default: 0 },
    assigneeId: { type: Schema.Types.ObjectId, ref: "User" },
    reporterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    labels: { type: [String], default: [] },
    blocks: [{ type: Schema.Types.ObjectId, ref: "Task" }],
    isBlockedBy: [{ type: Schema.Types.ObjectId, ref: "Task" }],
    dueDate: { type: Date },
    estimatedHours: { type: Number, default: 0 },
    isClientVisible: { type: Boolean, default: false },
    comments: { type: [commentSchema], default: [] },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

taskSchema.index({ tenantId: 1, projectId: 1, status: 1, order: 1 });
taskSchema.index({ tenantId: 1, issueKey: 1 }, { unique: true });

export const Task = model<ITask>("Task", taskSchema);
