"use client";
import { ArrowRight, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Appearance, entries } from "./shell";
import { Modal, Title, write } from "./ui";

const content: Record<string, [string, string[], string[]]> = {
	"/profile": [
		"Personal information and resumes stay private until secure sign-in is available.",
		["Profile", "Resume", "Preferences"],
		[
			"Professional summary · Skills · Experience · Education",
			"Resume versions · Verified achievements · Replacement history",
			"Target roles · Locations · Salary expectations · Work mode · Notice period",
		],
	],
	"/matches": [
		"Recommendations will compare each opening with your verified experience.",
		["Best matches", "Skill breakdown", "Compatibility"],
		[
			"Role relevance · Experience alignment · Explanation",
			"Matching skills · Missing skills · Mandatory qualifications",
			"Location · Work arrangement · Salary range",
		],
	],
	"/hiring-feed": [
		"Hiring announcements will appear separately from job boards. Only authorized sources and submitted content will be used.",
		["All posts", "Best matches", "Saved", "Applied"],
		[
			"Original post · Publication date · Hiring manager · Contact source",
			"Role · Company · Location · Skills · Match explanation",
			"Saved announcements · Original links",
			"Application history · Recruiter follow-up",
		],
	],
	"/applications": [
		"Organize applications and find your next action once tracking is connected.",
		["Board", "Table", "Schedule"],
		[
			"Interested · Applied · Assessment · Interview · Offer · Rejected · Archived",
			"Company · Role · Applied date · Status · Recruiter · Resume version · Notes",
			"Overdue follow-ups · Interviews · Reminders",
		],
	],
	"/recruiters": [
		"Contacts will include evidence and verification status before outreach.",
		["Directory", "Verification", "Timeline"],
		[
			"Recruiter · Company · Title · Associated roles",
			"Published source · Verified mailbox · Unverified contact",
			"Drafts · Sent messages · Replies",
		],
	],
	"/outreach": [
		"Sending is disabled. Drafts will require review before any message can leave the workspace.",
		["Drafts", "Review", "Sent", "Failures"],
		[
			"AI-generated drafts · Resume attachment · Recipient",
			"User approval · Contact verification · Suppression checks",
			"Gmail acceptance · Delivery evidence · Replies",
			"Delivery failure · Retry review",
		],
	],
	"/follow-ups": [
		"No reminders are scheduled. Opt-outs will prevent further outreach.",
		["Upcoming", "Overdue", "Replies"],
		[
			"Next action · Recipient · Due date",
			"Missed reminders · Review status",
			"Conversation history · Declined contact",
		],
	],
	"/automations": [
		"Automation is off. There are no scheduled imports or outbound messages.",
		["Schedules", "Safety", "Audit log"],
		[
			"Source refresh · Daily report",
			"Daily limits · Domain limits · Opt-outs · Manual review",
			"Execution time · Result · Failure reason",
		],
	],
	"/integrations/telegram": [
		"Coming soon. No bot is paired and no credentials are collected.",
		["Connection", "Alerts", "Preferences", "Actions"],
		[
			"Secure account pairing · Authorized user · Disconnect and revoke",
			"Daily digests · Strong matches · Hiring posts · Replies · Applications · Interviews",
			"Minimum match · Location · Salary · Remote work · Frequency · Quiet hours",
			"Save · Dismiss · View details · Open in dashboard",
		],
	],
};
export function Preview({ path }: { path: string }) {
	const [, name, Icon] = entries.find((e) => e[0] === path) ?? entries[0];
	const [sub, tabs, fields] = content[path];
	const [index, set] = useState(0);
	const board = path === "/applications" && index === 0;
	return (
		<div className="stack">
			<Title name={name} sub={sub}>
				<span className="tag on">
					<LockKeyhole />
					Preview
				</span>
			</Title>
			<div className="row flex-wrap">
				{tabs.map((t, i) => (
					<button
						className="btn"
						key={t}
						type="button"
						aria-pressed={index === i}
						onClick={() => set(i)}
					>
						{t}
					</button>
				))}
			</div>
			<section className="card stack">
				<div className="row">
					<span className="mark">
						<Icon />
					</span>
					<div>
						<h2>{tabs[index]}</h2>
						<p>Planned {board ? "stages" : "features"} · No live records</p>
					</div>
				</div>
				<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
					{fields[index].split(" · ").map((text) => (
						<div key={text} className="rounded-lg p-4 bg-[var(--bg)]">
							<strong>{text}</strong>
							{board && (
								<div className="h-14 border border-dashed rounded-lg mt-3 border-[var(--line)]" />
							)}
						</div>
					))}
				</div>
			</section>
			<Link className="textlink" href="/jobs">
				Browse available jobs <ArrowRight />
			</Link>
		</div>
	);
}
export function Preferences({ only = false }: { only?: boolean }) {
	const [clear, confirm] = useState(false);
	return (
		<div className="stack">
			<Title
				name={only ? "Appearance" : "Settings"}
				sub="Local workspace · Preferences apply to this browser."
			/>
			<section className="card stack">
				<h2>Appearance</h2>
				<Appearance />
				<small>Changes are saved immediately.</small>
			</section>
			{!only && (
				<>
					<section className="card">
						<h2>Preferences and integrations</h2>
						{[
							["Account & resume", "/profile"],
							["Notifications & Telegram", "/integrations/telegram"],
							["AI preferences", "/matches"],
							["Automation controls", "/automations"],
						].map(([text, to]) => (
							<Link className="between line" href={to} key={to}>
								{text}
								<span className="row muted">
									Preview <ArrowRight />
								</span>
							</Link>
						))}
					</section>
					<section className="card stack">
						<h2>Privacy and data</h2>
						<p>
							Bookmarks, dismissed job IDs and import history are stored in this
							browser. Clearing them leaves imported jobs in the workspace.
						</p>
						<button
							type="button"
							className="btn error self-start"
							onClick={() => confirm(true)}
						>
							Clear local activity
						</button>
					</section>
				</>
			)}
			{clear && (
				<Modal title="Clear local activity?" close={() => confirm(false)}>
					<p>
						This permanently clears this browser’s bookmarks, dismissals and
						import history.
					</p>
					<div className="row mt-4">
						<button
							type="button"
							className="btn"
							onClick={() => confirm(false)}
						>
							Cancel
						</button>
						<button
							type="button"
							className="btn error"
							onClick={() => {
								for (const key of ["runs", "saved", "hidden"]) write(key, []);
								write("browsed", false);
								confirm(false);
							}}
						>
							Clear permanently
						</button>
					</div>
				</Modal>
			)}
		</div>
	);
}
