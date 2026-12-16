import { model, Schema } from "mongoose";
import { ISprint, SprintStatus } from "./sprint.interface";

const sprintSchema = new Schema<ISprint>(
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
    name: { type: String, required: true, trim: true },
    goal: { type: String, default: "" },
    status: {
      type: String,
      enum: Object.values(SprintStatus),
      default: SprintStatus.PLANNED,
    },
    startDate: { type: Date },
    endDate: { type: Date },
    completedAt: { type: Date },
    committedPoints: { type: Number, default: 0 },
    completedPoints: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

sprintSchema.index({ tenantId: 1, projectId: 1, status: 1 });

export const Sprint = model<ISprint>("Sprint", sprintSchema);
