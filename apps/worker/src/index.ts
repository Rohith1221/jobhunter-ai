import { redisUrl } from "@jh/shared";
import { Worker } from "bullmq";

const url = redisUrl.safeParse(process.env.REDIS_URL);
if (!url.success) throw new Error("Invalid REDIS_URL");
const worker = new Worker(
	"foundation",
	async (job) => {
		if (job.name !== "ping") throw new Error("Unsupported job");
		return "pong";
	},
	{ connection: { url: url.data } },
);
worker.on("error", () =>
	console.error(JSON.stringify({ event: "worker_error" })),
);
worker.on("ready", () =>
	console.info(JSON.stringify({ event: "worker_ready" })),
);
for (const signal of ["SIGTERM", "SIGINT"])
	process.once(signal, () => worker.close());
