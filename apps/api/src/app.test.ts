import { config } from "@jh/shared";
import { expect, it } from "vitest";
import { buildApp } from "./app";

it("rejects incomplete or invalid settings", () => {
	expect(config.safeParse({}).success).toBe(false);
	const env = {
		DATABASE_URL: "postgresql://localhost/db",
		REDIS_URL: "redis://localhost",
	};
	expect(config.parse(env).API_PORT).toBe(4000);
	expect(config.safeParse({ ...env, API_PORT: 0 }).success).toBe(false);
});
for (const database of [true, false])
	for (const redis of [true, false]) {
		it(`readiness database=${database} redis=${redis}`, async () => {
			const probe = (ok: boolean) => async () => {
				if (!ok) throw new Error("secret");
			};
			const app = buildApp(probe(database), probe(redis));
			try {
				expect((await app.inject("/health")).statusCode).toBe(200);
				const r = await app.inject("/health/ready");
				expect(r.statusCode).toBe(database && redis ? 200 : 503);
				expect(r.json()).toEqual({ database, redis });
			} finally {
				await app.close();
			}
		});
	}
