import { z } from "zod";

export const itemSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().min(1, "Description is required").max(2000),
  imageUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

export type ItemFormValues = z.infer<typeof itemSchema>;
