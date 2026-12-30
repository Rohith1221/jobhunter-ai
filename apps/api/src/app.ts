import limit from "@fastify/rate-limit";
import Fastify from "fastify";

type Probe = () => Promise<unknown>;
async function available(probe: Probe) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		await Promise.race([
			probe(),
			new Promise((_, reject) => {
				timer = setTimeout(reject, 2000);
			}),
		]);
		return true;
	} catch {
		return false;
	} finally {
		clearTimeout(timer);
	}
}
export function buildApp(db: Probe, cache: Probe, logger = false) {
	const app = Fastify({ logger, disableRequestLogging: true });
	app.register(limit, { max: 90, timeWindow: "1 minute" });
	app.setErrorHandler((error, _, reply) => {
		const status = (error as { statusCode?: number }).statusCode ?? 500;
		app.log.warn({ status }, "Request failed");
		reply.code(status).send({ error: "Request failed" });
	});
	app.get("/health", async () => ({ ok: true }));
	app.get("/health/ready", async (_, reply) => {
		const [database, redis] = await Promise.all([
			available(db),
			available(cache),
		]);
		return reply.code(database && redis ? 200 : 503).send({ database, redis });
	});
	return app;
}
