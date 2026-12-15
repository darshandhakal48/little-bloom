import { z } from "zod";

export interface Env {
  NODE_ENV: "development" | "test" | "production";
  PORT: number;
  APP_URL?: string;
  NEXT_PUBLIC_SITE_URL?: string;
  NEXT_PUBLIC_ALLOW_INDEXING?: string;
}

type NodeEnv = "development" | "test" | "production";

const serverSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().default(3000),
  APP_URL: z.string().optional(),
});

const clientSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().optional(),
  NEXT_PUBLIC_ALLOW_INDEXING: z.string().optional(),
});

const isServer = typeof window === "undefined";

const getNodeEnv = (): NodeEnv => {
  if (process.env.NODE_ENV === "production") {
    return "production";
  }
  if (process.env.NODE_ENV === "test") {
    return "test";
  }
  return "development";
};

const createEnv = (): Env => {
  if (isServer) {
    const combinedSchema = serverSchema.extend(clientSchema.shape);
    const result = combinedSchema.safeParse(process.env);

    if (!result.success) {
      console.error(
        "Invalid server environment variables:",
        z.treeifyError(result.error),
      );
      throw new Error("Invalid server environment variables");
    }

    return {
      NODE_ENV: result.data.NODE_ENV,
      PORT: result.data.PORT,
      APP_URL: result.data.APP_URL,
      NEXT_PUBLIC_SITE_URL: result.data.NEXT_PUBLIC_SITE_URL,
      NEXT_PUBLIC_ALLOW_INDEXING: result.data.NEXT_PUBLIC_ALLOW_INDEXING,
    };
  }

  const clientResult = clientSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_ALLOW_INDEXING: process.env.NEXT_PUBLIC_ALLOW_INDEXING,
  });

  if (!clientResult.success) {
    console.error(
      "Invalid client environment variables:",
      z.treeifyError(clientResult.error),
    );
    throw new Error("Invalid client environment variables");
  }

  return {
    NODE_ENV: getNodeEnv(),
    PORT: 3000,
    NEXT_PUBLIC_SITE_URL: clientResult.data.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_ALLOW_INDEXING: clientResult.data.NEXT_PUBLIC_ALLOW_INDEXING,
  };
};

export const env: Env = createEnv();
