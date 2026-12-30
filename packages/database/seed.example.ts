import { db } from "./src/index";

const skills =
	"Node.js,JavaScript,TypeScript,Python,Fastify,Express,FastAPI,REST APIs,Microservices,MySQL,PostgreSQL,Oracle,MongoDB,Redis,Kafka,Docker,Kubernetes,React,Next.js".split(
		",",
	);
try {
	await db.user.upsert({
		where: { key: "primary" },
		update: {},
		create: {
			key: "primary",
			automationSettingRecords: { create: {} },
			userProfileRecords: {
				create: {
					name: "",
					company: "",
					position: "",
					years: 0,
					education: "",
					roles: [
						"Backend SDE-1",
						"Backend SDE-2",
						"Backend Engineer",
						"Software Engineer",
					],
					locations: ["India"],
					workModes: ["WFO", "Hybrid", "Remote"],
					portfolio: "",
					skills: {
						connectOrCreate: skills.map((name) => ({
							where: { name },
							create: { name },
						})),
					},
				},
			},
		},
	});
} catch {
	console.error(
		"Seed failed. Check database configuration and migration status.",
	);
	process.exitCode = 1;
} finally {
	await db.$disconnect();
}
