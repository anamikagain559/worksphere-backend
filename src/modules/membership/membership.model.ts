import { model, Schema } from "mongoose";
import { IMembership, TenantRole } from "./membership.interface";

const projectOverrideSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    role: {
      type: String,
      enum: Object.values(TenantRole),
      required: true,
    },
    canManageBoard: { type: Boolean, default: false },
    canManageSprints: { type: Boolean, default: false },
  },
  { _id: false }
);

const membershipSchema = new Schema<IMembership>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: Object.values(TenantRole),
      default: TenantRole.MEMBER,
    },
    projectOverrides: {
      type: [projectOverrideSchema],
      default: [],
    },
    hourlyRate: { type: Number, default: 75 },
    weeklyCapacityHours: { type: Number, default: 40 },
    status: {
      type: String,
      enum: ["ACTIVE", "INVITED", "SUSPENDED"],
      default: "ACTIVE",
    },
    invitedBy: { type: Schema.Types.ObjectId, ref: "User" },
    joinedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

membershipSchema.index({ tenantId: 1, userId: 1 }, { unique: true });

export const Membership = model<IMembership>("Membership", membershipSchema);
