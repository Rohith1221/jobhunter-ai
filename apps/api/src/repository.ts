import { db } from "@jh/database";
import type { Store } from "./discovery";
export const repository: Store = {
	async save(rows) {
		await db.$transaction(
			async (tx) => {
				const companies = new Map<string, string>();
				for (const { normalizedName, company, publishedAt, ...data } of rows) {
					let companyId = companies.get(normalizedName);
					if (!companyId) {
						const result = await tx.company.upsert({
							where: { normalizedName },
							create: { normalizedName, name: company, sources: [] },
							update: { normalizedName },
						});
						companyId = result.id;
						companies.set(normalizedName, companyId);
					}
					await tx.job.upsert({
						where: { fingerprint: data.fingerprint },
						create: { ...data, companyId, publishedAt },
						update: {
							description: data.description,
							lastDiscoveredAt: new Date(),
							publishedAt,
							active: true,
							details: Object.keys(data.details).length
								? data.details
								: undefined,
						},
					});
				}
			},
			{ timeout: 60000 },
		);
	},
	async list({ q, source, location, page, sort }) {
		const term = { contains: q, mode: "insensitive" as const };
		const where = {
			source,
			location: { contains: location, mode: "insensitive" as const },
			OR: [{ company: { name: term } }, { title: term }, { description: term }],
		};
		const [items, total] = await db.$transaction([
			db.job.findMany({
				where,
				include: { company: { select: { name: true } } },
				orderBy: [
					sort === "published"
						? { publishedAt: { sort: "desc", nulls: "last" } }
						: sort === "title"
							? { title: "asc" }
							: { lastDiscoveredAt: "desc" },
					{ id: "asc" },
				],
				skip: (page - 1) * 20,
				take: 20,
			}),
			db.job.count({ where }),
		]);
		return { items, total };
	},
};
