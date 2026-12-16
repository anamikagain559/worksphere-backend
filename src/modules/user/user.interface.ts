import { Types } from "mongoose";

export enum GlobalRole {
  SUPER_ADMIN = "SUPER_ADMIN",
  USER = "USER",
}

export enum IsActive {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  BLOCKED = "BLOCKED",
}

export interface IUser {
  _id?: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  avatar?: string;
  jobTitle?: string;
  timezone?: string;
  role: GlobalRole;
  isActive: IsActive;
  isVerified: boolean;
  isDeleted: boolean;
  lastActiveAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
