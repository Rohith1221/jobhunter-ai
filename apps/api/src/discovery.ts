import { createHash } from "node:crypto";
import {
	type Filters,
	type ImportRequest,
	type JobSource,
	type Vacancy,
	vacancy,
} from "@jh/shared";

const clean = (s: string) => s.normalize("NFKC").trim().replace(/\s+/g, " ");
export function normalize(j: Vacancy, source: string) {
	const {
		company,
		title,
		location,
		url,
		description,
		publishedAt,
		...details
	} = j;
	const key = new URL(url);
	for (const name of [...key.searchParams.keys()])
		if (/^(utm_|gh_src$|trackingid$|lever-source$)/i.test(name))
			key.searchParams.delete(name);
	key.searchParams.sort();
	key.pathname = key.pathname.replace(/\/+$/, "");
	if (!key.hash.startsWith("#/")) key.hash = "";
	const [normalizedName, t, l] = [company, title, location].map((v) =>
		clean(v).toLowerCase(),
	);
	const fingerprint = createHash("sha256")
		.update(JSON.stringify([normalizedName, t, l, key.href]))
		.digest("hex");
	return {
		normalizedName,
		company: clean(company),
		fingerprint,
		source,
		title: clean(title),
		location: clean(location),
		description,
		url,
		publishedAt: publishedAt ? new Date(publishedAt) : undefined,
		details,
	};
}
export type RecordInput = ReturnType<typeof normalize>;
export interface Store {
	save(rows: RecordInput[]): Promise<void>;
	list(filters: Filters): Promise<unknown>;
}
export class Discovery {
	constructor(
		private sources: Record<ImportRequest["source"], JobSource>,
		private store: Store,
	) {}
	list(filters: Filters) {
		return this.store.list(filters);
	}
	async ingest(input: ImportRequest) {
		const rows = await this.sources[input.source].load(input).catch(() => {
			throw Object.assign(Error(), {
				statusCode: input.source === "career" ? 422 : 502,
			});
		});
		const unique = new Map<string, RecordInput>();
		let skipped = 0;
		for (const row of rows) {
			const parsed = vacancy.safeParse(row);
			if (!parsed.success) {
				skipped++;
				continue;
			}
			const job = normalize(parsed.data, input.source);
			unique.set(job.fingerprint, job);
		}
		if (unique.size) await this.store.save([...unique.values()]);
		return {
			processed: unique.size,
			skipped,
			duplicates: rows.length - skipped - unique.size,
		};
	}
}
