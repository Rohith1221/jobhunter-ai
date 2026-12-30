"use client";
import {
	ArrowLeft,
	ArrowUpRight,
	Bookmark,
	BriefcaseBusiness,
	EyeOff,
	MapPin,
	Search,
	SlidersHorizontal,
	X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { date, type Job, type Source, types, useJobs, useMarks } from "./data";
import { Empty, Failure, Loading, Modal, Title, write } from "./ui";

function Logo({ job }: { job: Job }) {
	return (
		<span className="mark">{job.company.name.slice(0, 2).toUpperCase()}</span>
	);
}
function Save({ job }: { job: Job }) {
	const { ids, toggle } = useMarks(),
		on = ids.includes(job.id);
	return (
		<button
			type="button"
			className="icon"
			title={on ? "Remove bookmark" : "Save in this browser"}
			aria-label={"Save " + job.title}
			aria-pressed={on}
			onClick={() => toggle(job.id)}
		>
			<Bookmark fill={on ? "currentColor" : "none"} />
		</button>
	);
}
function Detail({ job: j }: { job: Job }) {
	const hidden = useMarks("hidden");
	return (
		<article className="card stack detail">
			<div className="row">
				<Logo job={j} />
				<strong className="flex-1">{j.company.name}</strong>
				<Save job={j} />
			</div>
			<div>
				<h2 className="text-[22px]">{j.title}</h2>
				<p className="row">
					<MapPin />
					{j.location}
				</p>
			</div>
			<div className="row flex-wrap">
				{[
					j.active ? "Active" : "Inactive",
					j.details?.workMode,
					j.details?.experience,
					j.details?.salary,
					...(j.details?.requiredSkills ?? []),
				].map(
					(v) =>
						v && (
							<span className="tag" key={v}>
								{v}
							</span>
						),
				)}
			</div>
			<div className="row flex-wrap actions">
				<a className="primary" target="_blank" rel="noreferrer" href={j.url}>
					Apply at source <ArrowUpRight />
				</a>
				<button
					type="button"
					className="btn"
					onClick={() => hidden.toggle(j.id)}
				>
					<EyeOff />
					{hidden.ids.includes(j.id) ? "Restore" : "Dismiss"}
				</button>
			</div>
			<p>
				{types[j.source as Source]} ·{" "}
				{j.publishedAt
					? "Published " + date(j.publishedAt)
					: "Publication date unavailable"}{" "}
				· Seen {date(j.lastDiscoveredAt)}
			</p>
			<div>
				<h3>Job description</h3>
				<p className="whitespace-pre-wrap leading-7">{j.description}</p>
			</div>
			{j.details?.preferredSkills?.length ? (
				<p>Preferred skills · {j.details.preferredSkills.join(", ")}</p>
			) : null}
			<small>
				AI matching, recruiter information and application tracking are in
				preview. Opening a link does not mark a job as applied.
			</small>
		</article>
	);
}
export function FullJob({ id }: { id: string }) {
	const { page, failed, retry } = useJobs("", true, id),
		p = useSearchParams();
	const job = page?.items.find((j) => j.id === id);
	return (
		<div className="stack max-w-3xl mx-auto">
			<Link
				className="textlink"
				href={
					(p.get("from") === "saved" ? "/saved" : "/jobs") + "?" + p.toString()
				}
			>
				<ArrowLeft />
				Back to results
			</Link>
			{failed ? (
				<Failure retry={retry} />
			) : !page ? (
				<Loading />
			) : job ? (
				<Detail job={job} />
			) : (
				<Empty
					icon={Search}
					name="Listing unavailable"
					sub="It may no longer be in your workspace."
				/>
			)}
		</div>
	);
}
function filterJob(j: Job, p: URLSearchParams) {
	const mode = p.get("mode"),
		days = Number(p.get("days"));
	if (
		mode &&
		["Remote", "Hybrid", "On-site"].includes(mode) &&
		!new RegExp(
			mode === "On-site"
				? "on.?site|wfo"
				: mode === "Remote"
					? "remote|telecommute"
					: mode,
			"i",
		).test(j.details?.workMode ?? j.location)
	)
		return false;
	if (
		days &&
		(!j.publishedAt || Date.parse(j.publishedAt) < Date.now() - days * 86400000)
	)
		return false;
	return ["experience", "salary"].every((k) =>
		String(j.details?.[k as "experience" | "salary"] ?? "")
			.toLowerCase()
			.includes(p.get(k)?.toLowerCase() ?? ""),
	);
}
export default function Browse() {
	const path = usePathname(),
		saved = path === "/saved",
		marks = useMarks(),
		hidden = useMarks("hidden");
	const query = useSearchParams().toString(),
		p = new URLSearchParams(query);
	const [show, set] = useState(false),
		[selected, pick] = useState(""),
		[search, type] = useState(p.get("q") ?? "");
	const pageNo = Math.max(1, Number(p.get("page")) || 1);
	const remote = new URLSearchParams();
	for (const k of ["q", "location", "source", "sort"])
		if (p.get(k)) remote.set(k, p.get(k) as string);
	const aggregate =
		saved ||
		hidden.ids.length > 0 ||
		["mode", "days", "experience", "salary", "state"].some((k) => p.has(k));
	if (!aggregate) remote.set("page", String(pageNo));
	const { page, failed, retry } = useJobs(remote.toString(), aggregate);
	const matches =
		page?.items.filter(
			(j) =>
				(!(saved || p.get("state") === "Saved") || marks.ids.includes(j.id)) &&
				hidden.ids.includes(j.id) === (p.get("state") === "Dismissed") &&
				filterJob(j, p),
		) ?? [];
	const items = aggregate
		? matches.slice((pageNo - 1) * 20, pageNo * 20)
		: matches;
	const total = aggregate ? matches.length : (page?.total ?? 0);
	const job = items.find((j) => j.id === selected) ?? items[0];
	const list = useRef<HTMLDivElement>(null);
	const chips = [...p].filter(([k]) => !["page", "sort", "from"].includes(k));
	const update = useCallback(
		(values: Record<string, string>, replace = false) => {
			const next = new URLSearchParams(location.search);
			next.delete("page");
			for (const [k, v] of Object.entries(values)) {
				if (v) next.set(k, v);
				else next.delete(k);
			}
			window.history[replace ? "replaceState" : "pushState"](
				null,
				"",
				path + "?" + next,
			);
			list.current?.scrollTo(0, 0);
		},
		[path],
	);
	const q = p.get("q") ?? "";
	useEffect(() => {
		type(q);
	}, [q]);
	useEffect(() => {
		if (search === q) return;
		const id = setTimeout(() => update({ q: search }, true), 350);
		return () => clearTimeout(id);
	}, [search, q, update]);
	useEffect(() => {
		if (page?.total) {
			write("browsed", true);
			try {
				const offset = sessionStorage.getItem("return:" + path + "?" + query);
				if (offset) {
					window.scrollTo(0, Number(offset));
					sessionStorage.removeItem("return:" + path + "?" + query);
				}
			} catch {
				/* storage unavailable */
			}
		}
	}, [page, path, query]);
	const full = (j: Job) =>
		"/jobs/" + j.id + "?" + query + (saved ? "&from=saved" : "");
	return (
		<div className="stack">
			<Title
				name={saved ? "Saved Jobs" : "Browse Jobs"}
				sub={
					saved
						? "Bookmarks stored in this browser."
						: "Search the openings in your workspace."
				}
			/>
			<div className="row tools">
				<label className="relative flex-1">
					<Search className="absolute left-3 top-3" />
					<input
						aria-label="Search jobs"
						style={{ paddingLeft: 40 }}
						maxLength={100}
						placeholder="Role, company or keyword"
						value={search}
						onChange={(e) => type(e.target.value)}
					/>
				</label>
				<button type="button" className="btn" onClick={() => set(true)}>
					<SlidersHorizontal />
					Filters
				</button>
				<select
					aria-label="Sort jobs"
					value={p.get("sort") ?? "recent"}
					onChange={(e) => update({ sort: e.target.value })}
				>
					<option value="recent">Last seen</option>
					<option value="published">Newest posted</option>
					<option value="title">Title A–Z</option>
				</select>
			</div>
			{chips.length > 0 && (
				<div className="row flex-wrap">
					{chips.map(([k, v]) => (
						<button
							type="button"
							className="tag on"
							key={k}
							onClick={() => update({ [k]: "" })}
						>
							{k} · {v}
							<X />
						</button>
					))}
					<button
						className="textlink"
						type="button"
						onClick={() => {
							type("");
							history.pushState(null, "", path);
						}}
					>
						Clear all
					</button>
				</div>
			)}
			{show && (
				<Modal title="Filter jobs" kind="sheet" close={() => set(false)}>
					<form
						className="stack"
						onSubmit={(e) => {
							e.preventDefault();
							update(
								Object.fromEntries(new FormData(e.currentTarget)) as Record<
									string,
									string
								>,
							);
							set(false);
						}}
					>
						<label>
							Location
							<input
								name="location"
								maxLength={100}
								defaultValue={p.get("location") ?? ""}
							/>
						</label>
						<div className="grid grid-cols-2 gap-3">
							{Object.entries({
								source: Object.keys(types),
								mode: ["Remote", "Hybrid", "On-site"],
								days: ["1", "7", "30"],
								state: saved ? ["Dismissed"] : ["Saved", "Dismissed"],
							}).map(([k, opts]) => (
								<label key={k}>
									{
										(
											{
												source: "Source",
												mode: "Work mode",
												days: "Posted within",
												state: "Status",
											} as Record<string, string>
										)[k]
									}
									<select name={k} defaultValue={p.get(k) ?? ""}>
										<option value="">Any</option>
										{opts.map((v) => (
											<option key={v} value={v}>
												{k === "days" ? v + " days" : (types[v as Source] ?? v)}
											</option>
										))}
									</select>
								</label>
							))}
						</div>
						<label>
							Experience contains
							<input
								name="experience"
								defaultValue={p.get("experience") ?? ""}
							/>
						</label>
						<label>
							Salary contains
							<input name="salary" defaultValue={p.get("salary") ?? ""} />
						</label>
						<small>
							Filters use published fields. AI, employment type and application
							filters are unavailable.
						</small>
						<button className="primary" type="submit">
							Show jobs
						</button>
					</form>
				</Modal>
			)}
			{failed ? (
				<Failure retry={retry} />
			) : !page ? (
				<Loading />
			) : (
				<>
					<div className="between">
						<strong role="status">
							{total} {total === 1 ? "job" : "jobs"}
						</strong>
						{total > 20 && (
							<div className="row">
								<button
									type="button"
									className="btn"
									disabled={pageNo <= 1}
									onClick={() => update({ page: String(pageNo - 1) })}
								>
									Previous
								</button>
								{pageNo} / {Math.ceil(total / 20)}
								<button
									type="button"
									className="btn"
									disabled={pageNo * 20 >= total}
									onClick={() => update({ page: String(pageNo + 1) })}
								>
									Next
								</button>
							</div>
						)}
					</div>
					{!job ? (
						<Empty
							icon={saved ? Bookmark : BriefcaseBusiness}
							name={
								chips.length
									? "No matching jobs"
									: saved
										? "No saved jobs yet"
										: "No visible jobs yet"
							}
							sub={
								chips.length
									? "Remove a filter or try another keyword."
									: saved
										? "Bookmark an opening to keep it here."
										: "Add a public source or restore dismissed jobs in Filters."
							}
							to={saved ? "/jobs" : "/sources/new"}
							label={saved ? "Browse Jobs" : "Add Source"}
						/>
					) : (
						<div className="results">
							<div className="stack listings" ref={list}>
								{items.map((j) => (
									<article
										key={j.id}
										className={
											"card listing " + (job.id === j.id ? "chosen" : "")
										}
									>
										<div className="row items-start">
											<Logo job={j} />
											<div className="flex-1 min-w-0">
												<Link
													className="font-semibold"
													prefetch={false}
													href={full(j)}
													onNavigate={() => {
														try {
															sessionStorage.setItem(
																"return:" + path + "?" + query,
																String(window.scrollY),
															);
														} catch {
															/* optional */
														}
													}}
													onClick={(e) => {
														if (
															matchMedia("(min-width: 950px)").matches &&
															!e.ctrlKey &&
															!e.metaKey
														) {
															e.preventDefault();
															pick(j.id);
														}
													}}
												>
													{j.title}
												</Link>
												<p>{j.company.name}</p>
											</div>
											<Save job={j} />
										</div>
										<p className="my-3">
											{[j.location, j.details?.workMode, j.details?.salary]
												.filter((s, i, a) => s && a.indexOf(s) === i)
												.join(" · ")}
										</p>
										<div className="between">
											<span className="tag">{types[j.source as Source]}</span>
											<small>
												{j.publishedAt
													? "Posted " + date(j.publishedAt)
													: "Date unavailable"}
											</small>
										</div>
									</article>
								))}
							</div>
							<div className="preview" key={job.id}>
								<Detail job={job} />
							</div>
						</div>
					)}
				</>
			)}
		</div>
	);
}
