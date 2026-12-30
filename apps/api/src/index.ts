import { checkDatabase, db } from "@jh/database";
import { adapters } from "@jh/integrations";
import { settings } from "@jh/shared";
import { Redis } from "ioredis";
import { buildApp } from "./app";
import { Discovery } from "./discovery";
import { repository } from "./repository";
import { registerJobs } from "./routes";

const env = settings();
const cache = new Redis(env.REDIS_URL, {
	enableOfflineQueue: false,
	commandTimeout: 1800,
});
const app = buildApp(checkDatabase, () => cache.ping(), true);
registerJobs(app, new Discovery(adapters, repository));
cache.on("error", () => app.log.warn("Redis unavailable"));
app.addHook("onClose", async () => {
	cache.disconnect();
	await db.$disconnect();
});
for (const signal of ["SIGTERM", "SIGINT"])
	process.once(signal, () => app.close());
await app.listen({ host: "127.0.0.1", port: env.API_PORT });
