import { Types } from "mongoose";

export interface IBoardColumn {
  key: string;
  label: string;
  order: number;
  wipLimit: number; // 0 means unlimited
  isLocked?: boolean;
  color: string;
}

export interface IProject {
  _id?: Types.ObjectId;
  tenantId: Types.ObjectId;
  name: string;
  key: string; // e.g., "WS", "APP"
  description?: string;
  leadId?: Types.ObjectId;
  status: "ACTIVE" | "ON_HOLD" | "COMPLETED" | "ARCHIVED";
  columns: IBoardColumn[];
  taskCounter: number;
  startDate?: Date;
  targetEndDate?: Date;
  isClientVisible: boolean;
  createdBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export const DEFAULT_BOARD_COLUMNS: IBoardColumn[] = [
  { key: "BACKLOG", label: "Backlog", order: 0, wipLimit: 0, color: "#64748b" },
  { key: "IN_PROGRESS", label: "In Development", order: 1, wipLimit: 5, color: "#2563eb" },
  { key: "QA", label: "QA Review", order: 2, wipLimit: 4, color: "#9333ea" },
  { key: "STAGING", label: "Staging", order: 3, wipLimit: 3, color: "#d97706" },
  { key: "DONE", label: "Done", order: 4, wipLimit: 0, color: "#16a34a" },
];
