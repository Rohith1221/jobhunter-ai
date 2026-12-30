import { z } from "zod";

const text = z.string().trim().min(1).max(400);
const date = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);
const url = z
	.httpUrl()
	.max(3000)
	.refine((s) => {
		if (!URL.canParse(s)) return false;
		const u = new URL(s);
		return !u.username && !u.password;
	});
export const vacancy = z.object({
	company: text,
	title: text,
	location: text,
	description: z.string().trim().min(1).max(150000),
	url,
	publishedAt: date.optional(),
	workMode: text.optional(),
	experience: text.optional(),
	salary: text.optional(),
	requiredSkills: z.array(text).max(100).optional(),
	preferredSkills: z.array(text).max(100).optional(),
});
export type Vacancy = z.infer<typeof vacancy>;
export const sources = ["manual", "greenhouse", "lever", "career"] as const;
export const requestSchema = z.discriminatedUnion("source", [
	z.object({ source: z.literal("manual"), job: vacancy }),
	z.object({
		source: z.literal("career"),
		content: z.string().max(300000),
		url,
	}),
	z.object({
		source: z.enum(["greenhouse", "lever"]),
		company: text,
		board: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
	}),
]);
export type ImportRequest = z.infer<typeof requestSchema>;
export interface JobSource {
	load(input: ImportRequest): Promise<unknown[]>;
}
export const listSchema = z.object({
	q: z.string().trim().max(100).default(""),
	location: z.string().trim().max(100).default(""),
	source: z.enum(sources).optional(),
	sort: z.enum(["recent", "published", "title"]).default("recent"),
	page: z.coerce.number().int().positive().max(100000).default(1),
});
export type Filters = z.infer<typeof listSchema>;
export type Listing = {
	id: string;
	title: string;
	company: { name: string };
	description: string;
	location: string;
	source: string;
	publishedAt: string | null;
	url: string;
	active: boolean;
	lastDiscoveredAt: string;
	details: Partial<Vacancy> | null;
};
export const greenhouse = z.object({
	jobs: z.array(
		z
			.object({
				title: z.string(),
				location: z.object({ name: z.string() }),
				content: z.string(),
				absolute_url: z.string(),
				first_published: z.string().nullish(),
			})
			.catch(() => ({
				title: "",
				location: { name: "" },
				content: "",
				absolute_url: "",
			})),
	),
});
export const lever = z.array(
	z
		.object({
			text: z.string(),
			categories: z.object({ location: z.string() }),
			descriptionPlain: z.string(),
			lists: z
				.array(z.object({ text: z.string(), content: z.string() }))
				.optional(),
			hostedUrl: z.string(),
			workplaceType: z.string().optional(),
			salaryDescriptionPlain: z.string().optional(),
		})
		.catch(() => ({
			text: "",
			categories: { location: "" },
			descriptionPlain: "",
			hostedUrl: "",
		})),
);
export const posting = z.object({
	"@type": z.literal("JobPosting"),
	title: text,
	hiringOrganization: z.object({ name: text }),
	description: z.string(),
	datePosted: date.nullish(),
	jobLocationType: text.optional(),
	jobLocation: z
		.object({
			address: z.object({
				addressLocality: text.optional(),
				addressRegion: text.optional(),
				addressCountry: text.optional(),
			}),
		})
		.optional(),
	url: url.optional(),
});
