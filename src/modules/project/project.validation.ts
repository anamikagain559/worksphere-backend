import { z } from "zod";

const columnSchema = z.object({
  key: z.string().min(2).max(30),
  label: z.string().min(1).max(40),
  order: z.number().int().min(0),
  wipLimit: z.number().int().min(0).default(0),
  isLocked: z.boolean().default(false),
  color: z.string().default("#64748b"),
});

export const createProjectZodSchema = z.object({
  name: z.string().min(2, "Project name must be at least 2 characters").max(100),
  key: z
    .string()
    .min(2)
    .max(10)
    .regex(/^[A-Za-z0-9]+$/, "Project key must be alphanumeric"),
  description: z.string().max(1000).optional(),
  leadId: z.string().optional(),
  startDate: z.string().optional(),
  targetEndDate: z.string().optional(),
  isClientVisible: z.boolean().optional(),
  columns: z.array(columnSchema).min(2).optional(),
});

export const updateProjectZodSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(1000).optional(),
  leadId: z.string().optional(),
  status: z.enum(["ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]).optional(),
  startDate: z.string().optional(),
  targetEndDate: z.string().optional(),
  isClientVisible: z.boolean().optional(),
  columns: z.array(columnSchema).min(2).optional(),
});
