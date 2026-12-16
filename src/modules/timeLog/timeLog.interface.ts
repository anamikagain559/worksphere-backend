import { Types } from "mongoose";

export interface ITimeLog {
  _id?: Types.ObjectId;
  tenantId: Types.ObjectId;
  projectId: Types.ObjectId;
  taskId: Types.ObjectId;
  userId: Types.ObjectId;
  description?: string;
  startTime: Date;
  endTime?: Date;
  durationMinutes: number;
  isRunning: boolean;
  isBillable: boolean;
  hourlyRate: number;
  billableAmount: number;
  createdAt?: Date;
  updatedAt?: Date;
}
