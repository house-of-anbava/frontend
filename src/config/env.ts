import { z } from "zod";

const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_API_URL: z.string().url().default("http://localhost:8787"),
  NEXT_PUBLIC_MEDIA_URL: z.string().default("https://pub-placeholder.r2.dev"),
  NEXT_PUBLIC_SITE_NAME: z.string().default("Starter App"),
});

const sharedSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const schema = clientSchema.merge(sharedSchema);

const result = schema.safeParse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_MEDIA_URL: process.env.NEXT_PUBLIC_MEDIA_URL,
  NEXT_PUBLIC_SITE_NAME: process.env.NEXT_PUBLIC_SITE_NAME,
  NODE_ENV: process.env.NODE_ENV,
});

if (!result.success) {
  const lines = result.error.issues
    .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(
    `Invalid environment variables — copy .env.example to .env.local and fill in the values.\n${lines}`,
  );
}

export const env = result.data;
export type Env = typeof env;
