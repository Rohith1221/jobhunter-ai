import { adapters, GreenhouseAdapter, LeverAdapter } from "@jh/integrations";
import { expect, it } from "vitest";
import { buildApp } from "./app";
import { Discovery, normalize, type RecordInput } from "./discovery";
import { registerJobs } from "./routes";

const job = {
	company: "Example",
	title: "Backend Engineer",
	location: "India",
	description: "TypeScript",
	url: "https://example.org/jobs/1",
};
it("canonicalizes tracking and whitespace without merging different postings", () => {
	const key = normalize(job, "manual").fingerprint;
	expect(
		normalize(
			{
				...job,
				title: " BACKEND  engineer ",
				url: job.url + "/?utm_source=test",
			},
			"career",
		).fingerprint,
	).toBe(key);
	expect(
		normalize({ ...job, url: job.url + "?id=2" }, "manual").fingerprint,
	).not.toBe(key);
});
it("extracts career JSON-LD", async () => {
	const rows = await adapters.career.load({
		source: "career",
		content: JSON.stringify({
			"@type": "JobPosting",
			title: job.title,
			hiringOrganization: { name: job.company },
			description: "<p>TypeScript</p>",
		}),
		url: job.url,
	});
	expect(rows[0]).toMatchObject({
		description: "TypeScript",
		company: "Example",
	});
});
it("reads Lever without inventing a date", async () => {
	const provider = new LeverAdapter(async () => [
		{
			text: job.title,
			categories: { location: "India" },
			descriptionPlain: "Backend",
			hostedUrl: job.url,
		},
	]);
	expect(
		(
			await provider.load({
				source: "lever",
				board: "demo",
				company: "Example",
			})
		)[0],
	).toMatchObject({ location: "India", url: job.url });
});
it("validates imports, deduplicates and handles board failure", async () => {
	const row = {
		title: job.title,
		content: job.description,
		location: { name: "India" },
		absolute_url: job.url,
		updated_at: "2026-01-01",
	};
	const saved = new Map<string, RecordInput>();
	const app = buildApp(
		async () => true,
		async () => true,
	);
	registerJobs(
		app,
		new Discovery(
			{
				...adapters,
				greenhouse: new GreenhouseAdapter(async () => ({
					jobs: [row, row, {}],
				})),
				lever: new LeverAdapter(async () => {
					throw Error();
				}),
			},
			{
				async save(rows) {
					for (const r of rows) saved.set(r.fingerprint, r);
				},
				async list() {
					return [...saved.values()];
				},
			},
		),
	);
	const post = (payload: object) =>
		app.inject({ url: "/jobs", method: "POST", payload });
	try {
		expect(
			(
				await post({
					source: "manual",
					job: { ...job, url: "javascript:alert(1)" },
				})
			).statusCode,
		).toBe(400);
		expect((await post({ source: "manual", job })).statusCode).toBe(200);
		const board = { company: "Example", board: "demo" };
		expect((await post({ ...board, source: "greenhouse" })).json()).toEqual({
			processed: 1,
			skipped: 1,
			duplicates: 1,
		});
		expect(saved.size).toBe(1);
		expect([...saved.values()][0].publishedAt).toBeUndefined();
		expect((await post({ ...board, source: "lever" })).statusCode).toBe(502);
		expect((await app.inject("/jobs?page=-1")).statusCode).toBe(400);
		expect(
			(
				await app.inject({
					url: "/jobs",
					headers: { origin: "https://example.org" },
				})
			).statusCode,
		).toBe(403);
	} finally {
		await app.close();
	}
});
