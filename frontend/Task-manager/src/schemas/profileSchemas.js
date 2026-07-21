import { z } from "zod";

export const profileSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  password: z.union([z.literal(""), z.string().min(6, "Password must be at least 6 characters")]),
});
