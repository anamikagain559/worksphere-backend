import { z } from "zod";
import { TaskPriority, TaskType } from "./task.interface";

const FIBONACCI_POINTS = [0, 1, 2, 3, 5, 8, 13, 21];

export const createTaskZodSchema = z.object({
  projectId: z.string().min(1, "Project ID is required"),
  sprintId: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
  title: z.string().min(2, "Task title is required").max(200),
  description: z.string().max(5000).optional(),
  type: z.nativeEnum(TaskType).default(TaskType.TASK),
  status: z.string().default("BACKLOG"),
  priority: z.nativeEnum(TaskPriority).default(TaskPriority.MEDIUM),
  storyPoints: z
    .number()
    .refine((v) => FIBONACCI_POINTS.includes(v), {
      message: "Story points must follow Fibonacci scale (0, 1, 2, 3, 5, 8, 13, 21)",
    })
    .default(0),
  assigneeId: z.string().optional().nullable(),
  labels: z.array(z.string()).optional(),
  blocks: z.array(z.string()).optional(),
  isBlockedBy: z.array(z.string()).optional(),
  dueDate: z.string().optional().nullable(),
  estimatedHours: z.number().min(0).optional(),
  isClientVisible: z.boolean().optional(),
});

export const updateTaskZodSchema = createTaskZodSchema
  .omit({ projectId: true })
  .partial();

export const moveTaskZodSchema = z.object({
  status: z.string().min(1),
  order: z.number().int().min(0).default(0),
  sprintId: z.string().optional().nullable(),
});

export const addCommentZodSchema = z.object({
  body: z.string().min(1, "Comment cannot be empty").max(3000),
});
