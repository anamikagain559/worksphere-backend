import { Types } from "mongoose";

export enum TaskType {
  EPIC = "EPIC",
  STORY = "STORY",
  TASK = "TASK",
  SUBTASK = "SUBTASK",
}

export enum TaskPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT",
}

export interface ITaskComment {
  _id?: Types.ObjectId;
  authorId: Types.ObjectId;
  authorName: string;
  body: string; // Markdown supported
  mentions: string[];
  isClientComment?: boolean;
  createdAt?: Date;
}

export interface ITask {
  _id?: Types.ObjectId;
  tenantId: Types.ObjectId;
  projectId: Types.ObjectId;
  sprintId?: Types.ObjectId;
  parentId?: Types.ObjectId; // Hierarchical tree: Epic -> Story -> Task -> Subtask
  issueKey: string; // e.g., WS-101
  title: string;
  description?: string;
  type: TaskType;
  status: string; // Matches project column key (BACKLOG, IN_PROGRESS, QA, STAGING, DONE)
  priority: TaskPriority;
  storyPoints: number; // Fibonacci: 0, 1, 2, 3, 5, 8, 13, 21
  order: number;
  assigneeId?: Types.ObjectId;
  reporterId: Types.ObjectId;
  labels: string[];
  blocks: Types.ObjectId[];
  isBlockedBy: Types.ObjectId[];
  dueDate?: Date;
  estimatedHours?: number;
  isClientVisible: boolean;
  comments: ITaskComment[];
  createdAt?: Date;
  updatedAt?: Date;
}
