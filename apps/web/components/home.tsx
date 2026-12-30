"use client";
import {
	ArrowRight,
	ArrowUpRight,
	Blocks,
	Bookmark,
	BriefcaseBusiness,
	CalendarDays,
	Check,
	ChevronRight,
	Globe,
	History,
	Layers,
	Leaf,
	PenLine,
	Plus,
	Search,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
	date,
	type Job,
	type Run,
	type Source,
	types,
	useJobs,
	useMarks,
} from "./data";
import { Failure, Loading, useLocal } from "./ui";
export const sourceIcons = {
	greenhouse: Leaf,
	lever: Blocks,
	manual: PenLine,
	career: Globe,
};
export const sourceNotes = {
	greenhouse: "Import a public job board",
	lever: "Browse a company’s openings",
	manual: "Enter one role yourself",
	career: "Paste structured job data",
};
export function SourceIcon({ id }: { id: Source }) {
	const Icon = sourceIcons[id];
	return (
		<span className={"mark " + id}>
			<Icon />
		</span>
	);
}
function Recent({ items }: { items: Job[] }) {
	return (
		<section className="card">
			<div className="between">
				<h2>Recently seen</h2>
				<Link href="/jobs" className="textlink">
					View all <ArrowRight />
				</Link>
			</div>
			{items.slice(0, 5).map((j) => (
				<Link key={j.id} className="line row" href={"/jobs/" + j.id}>
					<span className="mark">
						{j.company.name.slice(0, 2).toUpperCase()}
					</span>
					<div className="min-w-0 flex-1">
						<strong>{j.title}</strong>
						<p>
							{j.company.name} · {j.location}
						</p>
					</div>
					<small>{date(j.lastDiscoveredAt)}</small>
					<ChevronRight />
				</Link>
			))}
		</section>
	);
}
export default function Home() {
	const { page, failed, retry } = useJobs(),
		saved = useMarks();
	const [today, set] = useState("");
	const [visited] = useLocal("browsed", false);
	const [runs] = useLocal<Run[]>("runs", []);
	useEffect(
		() =>
			set(
				new Date().toLocaleDateString(undefined, {
					weekday: "long",
					month: "long",
					day: "numeric",
					year: "numeric",
				}),
			),
		[],
	);
	if (failed) return <Failure retry={retry} />;
	if (!page) return <Loading />;
	const started = page.total > 0;
	const steps = [
		{
			name: "Add a job source",
			text: "Import a board or enter a job manually.",
			icon: Layers,
			url: "/sources/new",
			done: started,
		},
		{
			name: "Browse opportunities",
			text: "Narrow your search by role and location.",
			icon: Search,
			url: "/jobs",
			done: started && visited,
		},
		{
			name: "Save a job",
			text: "Bookmark roles to revisit on this device.",
			icon: Bookmark,
			url: "/saved",
			done: saved.ids.length > 0,
		},
	];
	const count = steps.filter((s) => s.done).length;
	return (
		<div className="stack home">
			<div className="between">
				<h1>{started ? "Your job search" : "Welcome to JobHunter AI"}</h1>
				<span className="row muted text-[13px]">
					<CalendarDays />
					{today}
				</span>
			</div>
			{!started ? (
				<section className="hero card">
					<div>
						<span className="label">Getting started</span>
						<h2>Find your next opportunity.</h2>
						<p>
							Bring job openings into one place, filter the results and save the
							roles that stand out.
						</p>
						<Link className="primary" href="/sources/new">
							<Plus />
							Add your first source
						</Link>
					</div>
				</section>
			) : (
				<div className="metrics card">
					{(
						[
							[BriefcaseBusiness, "Jobs in workspace", page.total, "/jobs"],
							[Bookmark, "Saved here", saved.ids.length, "/saved"],
							[History, "Imports logged here", runs.length, "/sources/history"],
						] as const
					).map(([Icon, label, n, url]) => (
						<Link key={url} href={url}>
							<div className="row muted">
								<Icon />
								{label}
							</div>
							<strong className="text-2xl">{n}</strong>
						</Link>
					))}
				</div>
			)}
			<div className="dashgrid">
				{started ? (
					<Recent items={page.items} />
				) : (
					<section className="card">
						<div className="between">
							<h2>Workspace setup</h2>
							<span className="tag on">{count} of 3 complete</span>
						</div>
						<progress
							className="w-full mt-4"
							value={count}
							max="3"
							aria-label="Workspace setup"
						/>
						{steps.map(({ name, text, icon: Icon, url, done }, i) => (
							<Link className="row line" key={url} href={url}>
								<span className={"mark " + (i && !done ? "quiet" : "")}>
									{done ? <Check /> : <Icon />}
								</span>
								<div className="flex-1">
									<strong>{name}</strong>
									<p className="text-[13px]">{text}</p>
								</div>
								<ChevronRight className="muted" />
							</Link>
						))}
					</section>
				)}
				<section className="card">
					{started && count < 3 && (
						<div className="mb-5">
							<strong>Workspace setup · {count}/3</strong>
							<progress
								className="w-full"
								value={count}
								max={3}
								aria-label="Workspace setup"
							/>
							<Link className="textlink" href="/jobs">
								Browse jobs and bookmark a role <ArrowRight />
							</Link>
						</div>
					)}
					<div className="between">
						<h2>{started ? "Quick actions" : "Available sources"}</h2>
						{started ? (
							<Link href="/sources" className="textlink">
								Manage
							</Link>
						) : (
							<Layers className="muted" />
						)}
					</div>
					{started && (
						<Link className="row line" href="/sources/new">
							<span className="mark">
								<Plus />
							</span>
							<strong className="flex-1">Add another source</strong>
							<ArrowRight />
						</Link>
					)}
					{(Object.keys(types) as Source[]).map((id) => (
						<Link
							key={id}
							href={"/sources/new?type=" + id}
							className="row line"
						>
							<SourceIcon id={id} />
							<div className="flex-1">
								<strong>{types[id]}</strong>
								<p className="text-[13px]">{sourceNotes[id]}</p>
							</div>
							<ArrowUpRight className="muted" />
						</Link>
					))}
				</section>
			</div>
			<section className="card">
				<div className="between">
					<h2>Recent activity</h2>
					<Link href="/sources/history" className="textlink">
						View history <ArrowRight />
					</Link>
				</div>
				{runs.length ? (
					runs.slice(0, 3).map((r) => (
						<div className="line between" key={r.time}>
							<span>
								{r.name} · {r.error ?? r.processed + " processed"}
							</span>
							<small>{new Date(r.time).toLocaleString()}</small>
						</div>
					))
				) : (
					<div className="row mt-4 muted">
						<History />
						Imports made in this browser will appear here.
					</div>
				)}
			</section>
		</div>
	);
}
