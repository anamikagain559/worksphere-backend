import { z } from "zod";

export const startTimerZodSchema = z.object({
  projectId: z.string().min(1),
  taskId: z.string().min(1),
  description: z.string().max(300).optional(),
  isBillable: z.boolean().default(true),
});

export const manualTimeLogZodSchema = z.object({
  projectId: z.string().min(1),
  taskId: z.string().min(1),
  description: z.string().max(300).optional(),
  durationMinutes: z.number().min(1, "Duration must be at least 1 minute"),
  isBillable: z.boolean().default(true),
  startTime: z.string().optional(),
});
