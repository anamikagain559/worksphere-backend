import { model, Schema } from "mongoose";
import { DEFAULT_BOARD_COLUMNS, IProject } from "./project.interface";

const boardColumnSchema = new Schema(
  {
    key: { type: String, required: true, uppercase: true, trim: true },
    label: { type: String, required: true, trim: true },
    order: { type: Number, required: true },
    wipLimit: { type: Number, default: 0, min: 0 },
    isLocked: { type: Boolean, default: false },
    color: { type: String, default: "#64748b" },
  },
  { _id: false }
);

const projectSchema = new Schema<IProject>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    key: { type: String, required: true, uppercase: true, trim: true },
    description: { type: String, default: "" },
    leadId: { type: Schema.Types.ObjectId, ref: "User" },
    status: {
      type: String,
      enum: ["ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"],
      default: "ACTIVE",
    },
    columns: {
      type: [boardColumnSchema],
      default: () => DEFAULT_BOARD_COLUMNS,
    },
    taskCounter: { type: Number, default: 0 },
    startDate: { type: Date },
    targetEndDate: { type: Date },
    isClientVisible: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

projectSchema.index({ tenantId: 1, key: 1 }, { unique: true });

export const Project = model<IProject>("Project", projectSchema);
