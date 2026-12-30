import { z } from "zod";
export const redisUrl = z.url({ protocol: /^rediss?$/ });
export const config = z.object({
	DATABASE_URL: z
		.url({ protocol: /^postgres(ql)?$/ })
		.refine((v) => !v.includes("REPLACE_ME")),
	REDIS_URL: redisUrl,
	API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
	AI_PROVIDER: z.literal("mock").default("mock"),
});
export const readiness = z.object({
	database: z.boolean(),
	redis: z.boolean(),
});
export function settings() {
	const result = config.safeParse(process.env);
	if (!result.success)
		throw new Error(
			"Invalid environment fields " +
				result.error.issues.map((i) => i.path.join(".")).join(", "),
		);
	return result.data;
}
export * from "./jobs";
