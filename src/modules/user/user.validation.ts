import { z } from "zod";

export const createUserZodSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(60),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/(?=.*[A-Z])/, "Must contain at least 1 uppercase letter")
    .regex(/(?=.*\d)/, "Must contain at least 1 number"),
  jobTitle: z.string().max(80).optional(),
  timezone: z.string().max(60).optional(),
  workspaceName: z.string().min(2).max(80).optional(),
});

export const updateUserZodSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  avatar: z.string().url().or(z.literal("")).optional(),
  jobTitle: z.string().max(80).optional(),
  timezone: z.string().max(60).optional(),
});
