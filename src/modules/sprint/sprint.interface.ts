import { Types } from "mongoose";

export enum SprintStatus {
  PLANNED = "PLANNED",
  ACTIVE = "ACTIVE",
  COMPLETED = "COMPLETED",
}

export interface ISprint {
  _id?: Types.ObjectId;
  tenantId: Types.ObjectId;
  projectId: Types.ObjectId;
  name: string;
  goal?: string;
  status: SprintStatus;
  startDate?: Date;
  endDate?: Date;
  completedAt?: Date;
  committedPoints: number;
  completedPoints: number;
  createdBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}
