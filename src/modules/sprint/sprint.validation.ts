import { z } from "zod";
import { SprintStatus } from "./sprint.interface";

export const createSprintZodSchema = z.object({
  projectId: z.string().min(1, "Project ID is required"),
  name: z.string().min(2, "Sprint name is required").max(80),
  goal: z.string().max(400).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const updateSprintZodSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  goal: z.string().max(400).optional(),
  status: z.nativeEnum(SprintStatus).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});
