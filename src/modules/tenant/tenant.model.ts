import { model, Schema } from "mongoose";
import { SubscriptionTier, TIER_QUOTA_MATRIX } from "./tenant.constant";
import { ITenant } from "./tenant.interface";

const tenantSchema = new Schema<ITenant>(
  {
    name: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: { type: String, default: "" },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    branding: {
      logoUrl: { type: String, default: "" },
      primaryColor: { type: String, default: "#2563eb" },
      accentColor: { type: String, default: "#0f172a" },
    },
    settings: {
      timezone: { type: String, default: "UTC" },
      locale: { type: String, default: "en-US" },
      dateFormat: { type: String, default: "YYYY-MM-DD" },
      currency: { type: String, default: "USD" },
      allowGuestPortals: { type: Boolean, default: true },
    },
    subscriptionTier: {
      type: String,
      enum: Object.values(SubscriptionTier),
      default: SubscriptionTier.FREE,
    },
    subscriptionStatus: {
      type: String,
      enum: ["ACTIVE", "PAST_DUE", "CANCELED", "TRIALING"],
      default: "ACTIVE",
    },
    quotas: {
      maxMembers: {
        type: Number,
        default: TIER_QUOTA_MATRIX[SubscriptionTier.FREE].maxMembers,
      },
      maxActiveProjects: {
        type: Number,
        default: TIER_QUOTA_MATRIX[SubscriptionTier.FREE].maxActiveProjects,
      },
      maxStorageMB: {
        type: Number,
        default: TIER_QUOTA_MATRIX[SubscriptionTier.FREE].maxStorageMB,
      },
      usedStorageMB: { type: Number, default: 0 },
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Tenant = model<ITenant>("Tenant", tenantSchema);
