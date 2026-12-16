import { Types } from "mongoose";

export enum GuestPortalAccessMode {
  READ_ONLY = "READ_ONLY",
  COMMENT_ONLY = "COMMENT_ONLY",
}

export interface IGuestPortal {
  _id?: Types.ObjectId;
  tenantId: Types.ObjectId;
  projectId: Types.ObjectId;
  title: string;
  clientName: string;
  clientEmail?: string;
  token: string;
  accessMode: GuestPortalAccessMode;
  expiresAt?: Date;
  isActive: boolean;
  createdBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}
