"use client";
import { ArrowRight, CheckCircle2, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { type Run, type Source, types } from "./data";
import { SourceIcon, sourceNotes } from "./home";
import { read, Title, write } from "./ui";

function detect(raw: string, source: Source) {
	if (!URL.canParse(raw)) return raw;
	const u = new URL(raw);
	if (
		(source === "greenhouse" &&
			["boards.greenhouse.io", "job-boards.greenhouse.io"].includes(
				u.hostname,
			)) ||
		(source === "lever" && u.hostname === "jobs.lever.co")
	)
		return u.pathname.split("/")[1];
	return "";
}
export default function Wizard() {
	const p = useSearchParams(),
		initial = p.get("type") as Source;
	const [step, next] = useState(Object.hasOwn(types, initial) ? 1 : 0);
	const [id, choose] = useState<Source>(initial || "manual");
	const [values, change] = useState<Record<string, string>>({
		company: p.get("company") ?? "",
		board: p.get("board") ?? "",
	});
	const [location, filter] = useState(""),
		[busy, start] = useState(false),
		[error, warn] = useState(""),
		[result, finish] = useState<Run>();
	const manual = id === "manual",
		career = id === "career",
		board = !(manual || career);
	function field(
		name: string,
		title: string,
		placeholder = "",
		kind = "text",
		required = true,
	) {
		const attrs = {
			id: name,
			name,
			placeholder,
			required,
			value: values[name] ?? "",
			onChange: (e: { target: { value: string } }) =>
				change({ ...values, [name]: e.target.value }),
		};
		return (
			<label htmlFor={name}>
				{title}
				{kind === "area" ? (
					<textarea {...attrs} rows={6} maxLength={career ? 300000 : 150000} />
				) : (
					<input
						{...attrs}
						maxLength={kind === "url" ? 3000 : 400}
						type={kind}
					/>
				)}
			</label>
		);
	}
	const fields: Record<string, string> = Object.fromEntries(
		Object.entries(values)
			.map(([k, v]) => [k, v.trim()])
			.filter(([, v]) => v),
	);
	if (board) fields.board = detect(fields.board ?? "", id);
	const name = career ? fields.url : fields.company;
	async function advance() {
		warn("");
		if (step === 1) {
			if (
				!name ||
				(manual && (!fields.title || !fields.location || !fields.description))
			)
				return warn("Fill in the required fields.");
			if (board && !/^[a-zA-Z0-9_-]{1,100}$/.test(fields.board))
				return warn("Enter a board ID or the matching public board URL.");
			if (!board && !/^https?:\/\//i.test(fields.url))
				return warn("Use an http or https link.");
			if (career) {
				try {
					const object = JSON.parse(fields.content);
					if (
						object["@type"] !== "JobPosting" ||
						!object.title ||
						!object.description ||
						!object.hiringOrganization?.name
					)
						throw Error();
				} catch {
					return warn(
						"Paste one JobPosting JSON object with title, description and hiringOrganization.name.",
					);
				}
			}
		}
		if (step < 3) {
			next(step + 1);
			return;
		}
		start(true);
		const time = Date.now();
		const run: Run = { name, source: id, board: fields.board, time, ms: 0 };
		try {
			const res = await fetch("/api/jobs", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(
					manual ? { source: id, job: fields } : { source: id, ...fields },
				),
			});
			const data = await res.json();
			if (!res.ok)
				run.error =
					(
						{
							400:
								"Check " +
								(data.fields?.join(", ") || "the source details") +
								".",
							422: "Invalid JobPosting. Check the JSON and dates.",
							429: "Too many imports. Retry in a minute.",
							502: "Could not read this board. Check its ID or try again later.",
						} as Record<number, string>
					)[res.status] ?? "Service unavailable. Check the status in Settings.";
			else
				Object.assign(run, {
					processed: data.processed,
					duplicates: data.duplicates,
					skipped: data.skipped,
				});
		} catch {
			run.error = "Connection lost. Check the job list before retrying.";
		}
		run.ms = Date.now() - time;
		write("runs", [run, ...read<Run[]>("runs", [])].slice(0, 100));
		start(false);
		if (run.error) warn(run.error);
		else finish(run);
	}
	const titles = [
		"Choose a source",
		"Enter details",
		"Set preferences",
		"Review import",
	];
	if (result)
		return (
			<section className="card empty">
				<CheckCircle2 />
				<h1>{result.processed ? "Import complete" : "No jobs imported"}</h1>
				<p>
					{result.processed} processed (new or refreshed) · {result.skipped}{" "}
					invalid · {result.duplicates} duplicates in this batch
				</p>
				<Link
					href={
						"/jobs?source=" + id + "&location=" + encodeURIComponent(location)
					}
					className="primary"
				>
					Browse jobs <ArrowRight />
				</Link>
				<Link className="textlink" href="/sources/history">
					View import history
				</Link>
			</section>
		);
	return (
		<div className="stack max-w-3xl mx-auto">
			<Title
				name="Add Source"
				sub="Import public openings into your workspace."
			/>
			<div className="card stack">
				<div className="between">
					<h2>{titles[step]}</h2>
					<small>Step {step + 1} of 4</small>
				</div>
				<progress
					aria-label="Import step"
					max={4}
					value={step + 1}
					className="w-full"
				/>
				{step === 0 ? (
					<>
						<div className="grid sm:grid-cols-2 gap-4">
							{(Object.keys(types) as Source[]).map((k) => (
								<button
									type="button"
									className="card sourceChoice text-left stack"
									key={k}
									onClick={() => {
										choose(k);
										next(1);
										if (k !== id) change({});
									}}
								>
									<div className="between">
										<SourceIcon id={k} />
										<ChevronRight />
									</div>
									<div>
										<h3>{types[k]}</h3>
										<p>{sourceNotes[k]}</p>
									</div>
								</button>
							))}
						</div>
						<small>
							Use only public sources you’re authorized to access. RSS, CSV and
							social feeds aren’t connected.
						</small>
					</>
				) : (
					<form
						className="stack"
						key={step}
						onSubmit={(e) => {
							e.preventDefault();
							advance();
						}}
					>
						<div className="row">
							<SourceIcon id={id} />
							<strong>{types[id]}</strong>
						</div>
						{step === 1 && (
							<>
								{!career &&
									field(
										"company",
										"Company name",
										id === "greenhouse"
											? "Grafana Labs"
											: id === "lever"
												? "Palantir"
												: "Employer name",
									)}
								{board ? (
									field(
										"board",
										"Board ID or public board URL",
										id === "greenhouse"
											? "grafanalabs"
											: "https://jobs.lever.co/palantir",
									)
								) : (
									<>
										{field("url", "Original job URL", "https://…", "url")}
										{manual ? (
											<>
												{field("title", "Job title")}
												{field("location", "Location")}
												{field("description", "Job description", "", "area")}
												<details>
													<summary>Optional details</summary>
													<div className="grid gap-3 mt-4 sm:grid-cols-2">
														{field(
															"publishedAt",
															"Date published",
															"",
															"date",
															false,
														)}
														{field(
															"workMode",
															"Work arrangement",
															"",
															"text",
															false,
														)}
														{field(
															"experience",
															"Experience",
															"",
															"text",
															false,
														)}
														{field("salary", "Salary", "", "text", false)}
													</div>
												</details>
											</>
										) : (
											field(
												"content",
												"JobPosting JSON-LD",
												"Paste one object without script tags",
												"area",
											)
										)}
									</>
								)}
							</>
						)}
						{step === 2 && (
							<>
								<label>
									Location filter after import (optional)
									<input
										maxLength={100}
										value={location}
										onChange={(e) => filter(e.target.value)}
										placeholder="All locations"
									/>
								</label>
								<p>
									{board ? "The entire public board will be imported. " : ""}
									This filter only changes the results you see. Imports run
									once, with no scheduled sync.
								</p>
							</>
						)}
						{step === 3 && (
							<>
								<div className="bg-[var(--bg)] rounded-xl p-4 max-h-80 overflow-auto">
									{Object.entries(fields).map(([k, v]) => (
										<div key={k} className="line">
											<small className="uppercase">{k}</small>
											<div>{v}</div>
										</div>
									))}
								</div>
								{board &&
									read<Run[]>("runs", []).some(
										(r) =>
											r.source === id && r.board === fields.board && !r.error,
									) && (
										<p className="notice">
											This board has been imported from this browser before.
										</p>
									)}
								<p>
									One-time import · {location || "All locations"} after import.
									Existing matches are refreshed. Public listings are visible to
									anyone with access to this local workspace.
								</p>
							</>
						)}
						{error && (
							<p role="alert" className="error">
								{error}
							</p>
						)}
						<div className="between">
							<button
								className="btn"
								disabled={busy}
								type="button"
								onClick={() => {
									warn("");
									next(step - 1);
								}}
							>
								Back
							</button>
							<button className="primary" disabled={busy} type="submit">
								{busy
									? "Importing…"
									: step === 3
										? error
											? "Retry"
											: "Confirm import"
										: "Continue"}
								<ArrowRight />
							</button>
						</div>
					</form>
				)}
			</div>
		</div>
	);
}
