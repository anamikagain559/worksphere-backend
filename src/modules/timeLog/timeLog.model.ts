import { model, Schema } from "mongoose";
import { ITimeLog } from "./timeLog.interface";

const timeLogSchema = new Schema<ITimeLog>(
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
    taskId: {
      type: Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    description: { type: String, default: "" },
    startTime: { type: Date, required: true, default: Date.now },
    endTime: { type: Date },
    durationMinutes: { type: Number, default: 0, min: 0 },
    isRunning: { type: Boolean, default: false },
    isBillable: { type: Boolean, default: true },
    hourlyRate: { type: Number, default: 75, min: 0 },
    billableAmount: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

timeLogSchema.index({ tenantId: 1, userId: 1, isRunning: 1 });

export const TimeLog = model<ITimeLog>("TimeLog", timeLogSchema);
