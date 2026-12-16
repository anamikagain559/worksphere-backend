import { z } from "zod";

export const loginZodSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export const changePasswordZodSchema = z.object({
  oldPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .regex(/(?=.*[A-Z])/, "Must contain at least 1 uppercase letter")
    .regex(/(?=.*\d)/, "Must contain at least 1 number"),
});
