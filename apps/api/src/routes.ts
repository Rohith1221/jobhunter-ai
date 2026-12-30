import { listSchema, requestSchema } from "@jh/shared";
import type { FastifyInstance } from "fastify";
import type { Discovery } from "./discovery";
export function registerJobs(app: FastifyInstance, service: Discovery) {
	app.register(async (scope) => {
		scope.addHook("onRequest", async (req, reply) => {
			if (
				!["localhost", "127.0.0.1"].includes(req.hostname) ||
				req.headers.origin
			)
				return reply.code(403).send({ error: "Local requests only" });
		});
		scope.get("/jobs", async (req, reply) => {
			const parsed = listSchema.safeParse(req.query);
			if (!parsed.success)
				return reply.code(400).send({ error: "Invalid filters" });
			return service.list(parsed.data);
		});
		scope.post(
			"/jobs",
			{ config: { rateLimit: { max: 6, timeWindow: "1 minute" } } },
			async (req, reply) => {
				if (!req.headers["content-type"]?.startsWith("application/json"))
					return reply.code(415).send();
				const input = requestSchema.safeParse(req.body);
				if (!input.success)
					return reply
						.code(400)
						.send({
							error: "Invalid fields",
							fields: input.error.issues.map((x) => x.path.join(".")),
						});
				return service.ingest(input.data);
			},
		);
	});
}
