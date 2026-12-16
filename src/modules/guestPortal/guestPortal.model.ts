import { model, Schema } from "mongoose";
import { GuestPortalAccessMode, IGuestPortal } from "./guestPortal.interface";

const guestPortalSchema = new Schema<IGuestPortal>(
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
    title: { type: String, required: true, trim: true },
    clientName: { type: String, required: true, trim: true },
    clientEmail: { type: String, lowercase: true, trim: true },
    token: { type: String, required: true, unique: true, index: true },
    accessMode: {
      type: String,
      enum: Object.values(GuestPortalAccessMode),
      default: GuestPortalAccessMode.COMMENT_ONLY,
    },
    expiresAt: { type: Date },
    isActive: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const GuestPortal = model<IGuestPortal>("GuestPortal", guestPortalSchema);
