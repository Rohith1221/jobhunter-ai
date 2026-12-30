"use client";
import { ArrowRight, History } from "lucide-react";
import Link from "next/link";
import { date, type Run, type Source, types, useCounts } from "./data";
import { SourceIcon } from "./home";
import { Empty, Loading, Title, useLocal } from "./ui";
export function Sources({ analytics = false }: { analytics?: boolean }) {
	const { counts, error } = useCounts();
	const sum = Object.values(counts).reduce((a, b) => a + b.total, 0);
	return (
		<div className="stack">
			<Title
				name={analytics ? "Analytics" : "Manage Sources"}
				sub={
					analytics
						? "Current listings by original source. Match and conversion reporting is in preview."
						: "One-time imports grouped by original source. Automatic synchronization is off."
				}
			/>
			{error ? (
				<p role="alert">
					Sources unavailable.{" "}
					<Link className="textlink" href="/settings">
						Check system status
					</Link>
				</p>
			) : !Object.keys(counts).length ? (
				<Loading />
			) : (
				<section className="card">
					<h2>
						{sum} {sum === 1 ? "job" : "jobs"} across your workspace
					</h2>
					{(Object.keys(types) as Source[]).map((id) => {
						const n = counts[id]?.total ?? 0,
							last = counts[id]?.items[0];
						return (
							<div className="line stack" key={id}>
								<div className="between">
									<div className="row">
										<SourceIcon id={id} />
										<div>
											<strong>{types[id]}</strong>
											<p>
												{n} {n === 1 ? "job" : "jobs"} ·{" "}
												{last
													? "Last seen " + date(last.lastDiscoveredAt)
													: "No listings"}
											</p>
										</div>
									</div>
									<div className="row">
										{n > 0 && (
											<Link className="btn" href={"/jobs?source=" + id}>
												View jobs
											</Link>
										)}
										<Link className="textlink" href={"/sources/new?type=" + id}>
											Import <ArrowRight />
										</Link>
									</div>
								</div>
								{analytics && (
									<progress
										value={n}
										max={sum || 1}
										aria-label={types[id]}
										className="w-full"
									/>
								)}
							</div>
						);
					})}
				</section>
			)}
			<Link className="textlink" href="/sources/history">
				<History />
				Review import history and errors
			</Link>
		</div>
	);
}
export function Runs() {
	const [runs] = useLocal<Run[]>("runs", []);
	return (
		<div className="stack">
			<Title
				name="Ingestion History"
				sub="Last 100 attempts from this browser. Processed counts include new and refreshed jobs."
			/>
			{!runs.length ? (
				<Empty
					icon={History}
					name="No imports recorded here"
					sub="Your next import will show its duration, results and any errors here."
					to="/sources/new"
					label="Add Source"
				/>
			) : (
				runs.map((run) => (
					<details className="card" key={run.time}>
						<summary>
							<strong>{run.name}</strong> · {types[run.source]} ·{" "}
							{new Date(run.time).toLocaleString()}{" "}
							<span className={"tag " + (run.error ? "error" : "on")}>
								{run.error ? "Failed" : run.processed + " processed"}
							</span>
						</summary>
						<p>
							{(run.ms / 1000).toFixed(1)} seconds ·{" "}
							{run.error ??
								run.skipped +
									" invalid · " +
									run.duplicates +
									" repeated in batch"}
						</p>
						{run.board && (
							<Link
								className="textlink"
								href={
									"/sources/new?" +
									new URLSearchParams({
										type: run.source,
										board: run.board,
										company: run.name,
									})
								}
							>
								Review board and import again
							</Link>
						)}
					</details>
				))
			)}
		</div>
	);
}
