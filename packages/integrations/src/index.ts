import {
	greenhouse,
	type ImportRequest,
	type JobSource,
	lever,
	posting,
} from "@jh/shared";

function plain(s: string) {
	return s
		.replaceAll("&lt;", "<")
		.replaceAll("&gt;", ">")
		.replace(/<[^>]*>/g, " ")
		.replaceAll("&amp;", "&")
		.replaceAll("&nbsp;", " ")
		.replace(/\s+/g, " ")
		.trim();
}
async function read(url: string) {
	const res = await fetch(url, {
		redirect: "error",
		signal: AbortSignal.timeout(12000),
	});
	if (!res.ok || !res.body) throw Error("Board unavailable");
	const reader = res.body.getReader(),
		decoder = new TextDecoder();
	let size = 0,
		data = "";
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		size += value.length;
		if (size > 16000000) {
			await reader.cancel();
			throw Error("Board too large");
		}
		data += decoder.decode(value, { stream: true });
	}
	return JSON.parse(data + decoder.decode()) as unknown;
}
export class GreenhouseAdapter implements JobSource {
	constructor(private get = read) {}
	async load(i: ImportRequest) {
		if (i.source !== "greenhouse") throw Error();
		return greenhouse
			.parse(
				await this.get(
					"https://boards-api.greenhouse.io/v1/boards/" +
						i.board +
						"/jobs?content=true",
				),
			)
			.jobs.map((j) => ({
				company: i.company,
				title: j.title,
				location: j.location.name,
				url: j.absolute_url,
				description: plain(j.content),
				publishedAt: j.first_published ?? undefined,
			}));
	}
}
export class LeverAdapter implements JobSource {
	constructor(private get = read) {}
	async load(i: ImportRequest) {
		if (i.source !== "lever") throw Error();
		return lever
			.parse(
				await this.get(
					"https://api.lever.co/v0/postings/" + i.board + "?mode=json",
				),
			)
			.map((j) => ({
				company: i.company,
				title: j.text,
				location: j.categories.location,
				url: j.hostedUrl,
				description: [
					j.descriptionPlain,
					...(j.lists ?? []).map((l) => l.text + " " + plain(l.content)),
				].join("\n"),
				workMode: j.workplaceType || undefined,
				salary: j.salaryDescriptionPlain || undefined,
			}));
	}
}
export class CompanyCareerAdapter implements JobSource {
	async load(i: ImportRequest) {
		if (i.source !== "career") throw Error();
		const p = posting.parse(JSON.parse(i.content));
		return [
			{
				company: p.hiringOrganization.name,
				title: p.title,
				url: p.url ?? i.url,
				description: plain(p.description),
				location:
					Object.values(p.jobLocation?.address ?? {}).join(", ") ||
					p.jobLocationType ||
					"Unspecified",
				workMode: p.jobLocationType,
				publishedAt: p.datePosted ?? undefined,
			},
		];
	}
}
export class ManualImportAdapter implements JobSource {
	async load(i: ImportRequest) {
		if (i.source !== "manual") throw Error();
		return [i.job];
	}
}
export const adapters = {
	manual: new ManualImportAdapter(),
	career: new CompanyCareerAdapter(),
	lever: new LeverAdapter(),
	greenhouse: new GreenhouseAdapter(),
};
