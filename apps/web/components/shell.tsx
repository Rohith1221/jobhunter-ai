"use client";
import {
	ArrowRight,
	Bell,
	Bookmark,
	BriefcaseBusiness,
	ChartNoAxesCombined,
	ChevronDown,
	Clock3,
	Columns3,
	Compass,
	Ellipsis,
	History,
	Layers,
	LayoutDashboard,
	type LucideIcon,
	Mail,
	Menu,
	Monitor,
	Moon,
	Newspaper,
	PanelLeft,
	Plus,
	Search,
	Send,
	Settings,
	Sparkles,
	Sun,
	UserRound,
	Users,
	Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { Modal, read, useLocal, write } from "./ui";

type Entry = [string, string, LucideIcon, boolean?];
export const groups: Record<string, Entry[]> = {
	Workspace: [
		["/", "Dashboard", LayoutDashboard],
		["/jobs", "Browse Jobs", BriefcaseBusiness],
		["/saved", "Saved Jobs", Bookmark],
		["/applications", "Applications", Columns3, true],
		["/matches", "AI Matches", Sparkles, true],
		["/hiring-feed", "Hiring Feed", Newspaper, true],
	],
	Discovery: [
		["/sources/new", "Add Source", Plus],
		["/sources", "Manage Sources", Layers],
		["/sources/history", "Ingestion History", History],
	],
	Outreach: [
		["/recruiters", "Recruiters", Users, true],
		["/outreach", "Email Outreach", Mail, true],
		["/follow-ups", "Follow-ups", Clock3, true],
	],
	Intelligence: [
		["/analytics", "Analytics", ChartNoAxesCombined],
		["/automations", "Automations", Zap, true],
		["/integrations/telegram", "Telegram Bot", Send, true],
	],
	Account: [
		["/profile", "My Profile & Resume", UserRound, true],
		["/settings", "Settings", Settings],
		["/appearance", "Appearance", Sun],
	],
};
export const entries = Object.values(groups).flat();
export function Appearance() {
	const [theme, set] = useLocal("theme", "system");
	return (
		<div className="row flex-wrap">
			{(["light", "dark", "system"] as const).map((name, i) => {
				const Icon = [Sun, Moon, Monitor][i];
				return (
					<button
						key={name}
						type="button"
						className="btn capitalize"
						aria-pressed={theme === name}
						onClick={() => set(name)}
					>
						<Icon />
						{name}
					</button>
				);
			})}
		</div>
	);
}
export default function Shell({ children }: { children: ReactNode }) {
	const path = usePathname(),
		router = useRouter();
	const current =
		entries.find(([url]) => url === path)?.[1] ??
		(path.startsWith("/jobs/") ? "Job details" : "Workspace");
	const [mini, collapse] = useLocal("mini", false),
		[folded, fold] = useLocal("folded", ["Outreach", "Intelligence"]);
	const [dialog, open] = useState(""),
		[term, search] = useState(""),
		[offline, setOffline] = useState(false);
	const [dark, setDark] = useState(false);
	const modeLabel = dark ? "Switch to light mode" : "Switch to dark mode";
	const [flash, setFlash] = useState<{ text: string; undo?: () => void }>();
	const close = () => open("");
	function palette() {
		search("");
		open("Search");
	}
	useEffect(() => {
		open("");
		document.title = current + " · JobHunter AI";
	}, [current]);
	useEffect(() => {
		const media = matchMedia("(prefers-color-scheme: dark)");
		const apply = () => {
			const t = read<string>("theme", "system");
			document.documentElement.dataset.theme =
				t === "system" ? (media.matches ? "dark" : "light") : t;
			setDark(document.documentElement.dataset.theme === "dark");
		};
		apply();
		media.addEventListener("change", apply);
		function keys(e: KeyboardEvent) {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
				e.preventDefault();
				if (!document.querySelector("dialog[open]")) {
					search("");
					open("Search");
				}
			}
		}
		const network = () => setOffline(!navigator.onLine);
		network();
		const notify = (e: Event) => setFlash((e as CustomEvent).detail);
		const handlers: Record<string, EventListener> = {
			"jh:theme": apply,
			storage: apply,
			online: network,
			offline: network,
			"jh:toast": notify,
			keydown: keys as EventListener,
		};
		for (const [name, fn] of Object.entries(handlers))
			window.addEventListener(name, fn);
		return () => {
			media.removeEventListener("change", apply);
			for (const [name, fn] of Object.entries(handlers))
				window.removeEventListener(name, fn);
		};
	}, []);
	useEffect(() => {
		if (flash) {
			const t = setTimeout(() => setFlash(undefined), 5500);
			return () => clearTimeout(t);
		}
	}, [flash]);
	function item([url, name, Icon, preview]: Entry) {
		const active =
			path === url || (url === "/jobs" && path.startsWith("/jobs/"));
		return (
			<Link
				prefetch={false}
				href={url}
				key={url}
				className="navitem"
				aria-label={name}
				title={name + (preview ? " (preview)" : "")}
				aria-current={active ? "page" : undefined}
				onClick={close}
			>
				<Icon />
				<span>{name}</span>
				{preview && <small>Preview</small>}
			</Link>
		);
	}
	const nav = (
		<nav aria-label="Workspace" className="sideNav">
			{Object.entries(groups).map(([name, list]) => {
				const shut = folded.includes(name);
				return (
					<div key={name} className="grouping">
						<button
							type="button"
							className="label between"
							aria-expanded={!shut}
							onClick={() =>
								fold(
									shut
										? folded.filter((x) => x !== name)
										: [...folded.filter((x) => x !== name), name],
								)
							}
						>
							{name}
							<ChevronDown className={shut ? "-rotate-90" : ""} />
						</button>
						<div className={shut ? "shut" : ""}>{list.map(item)}</div>
					</div>
				);
			})}
		</nav>
	);
	const avatar = (
		<Link
			className="avatar"
			title="Local workspace profile"
			aria-label="Local workspace profile"
			href="/profile"
		>
			<UserRound />
		</Link>
	);
	const hits = entries.filter(([, n]) =>
		n.toLowerCase().includes(term.toLowerCase()),
	);
	const go = () => {
		close();
		router.push(
			term.trim()
				? "/jobs?q=" + encodeURIComponent(term.trim())
				: (hits[0]?.[0] ?? "/jobs"),
		);
	};
	return (
		<div className={mini ? "frame mini" : "frame"}>
			<a className="sr-only focus:not-sr-only" href="#main">
				Skip to content
			</a>
			<aside className="sidebar">
				<Link href="/" className="brand row" aria-label="JobHunter AI home">
					<i>
						<Compass />
					</i>
					<span>
						JobHunter <b>AI</b>
					</span>
				</Link>
				{nav}
				<div className="foot row">
					{avatar}
					<div>
						<strong>Local workspace</strong>
						<br />
						<small>On this device</small>
					</div>
				</div>
			</aside>
			<div className="stage">
				<header className="top row">
					<button
						className="icon railToggle"
						type="button"
						onClick={() => collapse(!mini)}
						aria-label="Toggle sidebar"
						aria-expanded={!mini}
					>
						<PanelLeft />
					</button>
					<button
						className="icon drawerToggle"
						type="button"
						onClick={() => open("Navigation")}
						aria-label="Open navigation"
					>
						<Menu />
					</button>
					<strong className="crumb truncate">{current}</strong>
					<button
						type="button"
						className="find row"
						aria-label="Global search"
						onClick={palette}
					>
						<Search />
						<span>Search jobs or pages</span>
						<kbd>Ctrl K</kbd>
					</button>
					{path !== "/" && path !== "/sources/new" && (
						<Link
							href="/sources/new"
							className="primary topAdd"
							aria-label="Add Source"
						>
							<Plus />
							<span>Add Source</span>
						</Link>
					)}
					<button
						type="button"
						className="icon"
						aria-label={modeLabel}
						title={modeLabel}
						onClick={() => write("theme", dark ? "light" : "dark")}
					>
						{dark ? <Sun /> : <Moon />}
					</button>
					<button
						type="button"
						aria-label="Notifications"
						className="icon"
						onClick={() => open("Notifications")}
					>
						<Bell />
					</button>
					{avatar}
				</header>
				<main id="main">
					{offline && (
						<p role="status" className="notice mb-4">
							Offline · Public boards may be unavailable.
						</p>
					)}
					{children}
				</main>
			</div>
			<div className="bottom">
				{groups.Workspace.slice(0, 4).map(([url, , Icon], i) => (
					<Link
						href={url}
						key={url}
						aria-current={path === url ? "page" : undefined}
					>
						<Icon />
						{["Home", "Jobs", "Saved", "Applications"][i]}
					</Link>
				))}
				<button type="button" onClick={() => open("Navigation")}>
					<Ellipsis />
					More
				</button>
			</div>
			{dialog && (
				<Modal
					title={dialog}
					close={close}
					kind={dialog === "Navigation" ? "drawer" : ""}
				>
					{dialog === "Navigation" ? (
						nav
					) : dialog === "Notifications" ? (
						<>
							<p>
								Notifications are off. Check your recent imports for results.
							</p>
							<Link
								className="textlink mt-4"
								href="/sources/history"
								onClick={close}
							>
								View history <ArrowRight />
							</Link>
						</>
					) : (
						<>
							<form
								onSubmit={(e) => {
									e.preventDefault();
									go();
								}}
							>
								<input
									ref={(node) => {
										if (node) requestAnimationFrame(() => node.focus());
									}}
									aria-label="Search jobs or pages"
									placeholder="Search jobs or go to a page"
									value={term}
									maxLength={100}
									onChange={(e) => search(e.target.value)}
								/>
							</form>
							{term && (
								<button type="button" className="navitem w-full" onClick={go}>
									<Search />
									Search jobs for “{term}”
								</button>
							)}
							<div className="mt-3">{hits.map(item)}</div>
						</>
					)}
				</Modal>
			)}
			{flash && (
				<div className="flash row" role="status">
					{flash.text}
					{flash.undo && (
						<button
							type="button"
							className="underline"
							onClick={() => {
								flash.undo?.();
								setFlash(undefined);
							}}
						>
							Undo
						</button>
					)}
				</div>
			)}
		</div>
	);
}
