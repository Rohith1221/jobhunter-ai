"use client";
import { ArrowRight, type LucideIcon, X } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
export function Title({
	name,
	sub,
	children,
}: {
	name: string;
	sub?: string;
	children?: ReactNode;
}) {
	return (
		<div className="between">
			<div>
				<h1>{name}</h1>
				{sub && <p>{sub}</p>}
			</div>
			{children}
		</div>
	);
}
export function Empty({
	icon: Icon,
	name,
	sub,
	to,
	label,
}: {
	icon: LucideIcon;
	name: string;
	sub: string;
	to?: string;
	label?: string;
}) {
	return (
		<section className="card empty">
			<span className="mark">
				<Icon />
			</span>
			<h2>{name}</h2>
			<p>{sub}</p>
			{to && (
				<Link className="textlink" href={to}>
					{label}
					<ArrowRight />
				</Link>
			)}
		</section>
	);
}
export function Modal({
	title,
	close,
	children,
	kind = "",
}: {
	title: string;
	close: () => void;
	children: ReactNode;
	kind?: string;
}) {
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const d = ref.current;
		d?.showModal();
		return () => d?.close();
	}, []);
	return (
		<dialog aria-label={title} ref={ref} className={kind} onCancel={close}>
			<div className="between mb-4">
				<h2>{title}</h2>
				<button
					type="button"
					className="icon"
					aria-label="Close"
					onClick={close}
				>
					<X />
				</button>
			</div>
			{children}
		</dialog>
	);
}
export function read<T>(key: string, fallback: T): T {
	try {
		return JSON.parse(localStorage.getItem("jh:" + key) ?? "null") ?? fallback;
	} catch {
		return fallback;
	}
}
export function write(key: string, value: unknown) {
	try {
		localStorage.setItem("jh:" + key, JSON.stringify(value));
		window.dispatchEvent(new Event("jh:" + key));
		return true;
	} catch {
		toast("Browser storage unavailable. Change was not saved.");
		return false;
	}
}
export function useLocal<T>(key: string, initial: T) {
	const [value, set] = useState(initial);
	const fallback = useRef(initial);
	useEffect(() => {
		const refresh = () => set(read(key, fallback.current));
		refresh();
		window.addEventListener("jh:" + key, refresh);
		window.addEventListener("storage", refresh);
		return () => {
			window.removeEventListener("jh:" + key, refresh);
			window.removeEventListener("storage", refresh);
		};
	}, [key]);
	return [value, (next: T) => write(key, next)] as const;
}
export function toast(text: string, undo?: () => void) {
	window.dispatchEvent(new CustomEvent("jh:toast", { detail: { text, undo } }));
}
export function Loading() {
	return (
		<div role="status" className="stack">
			<span className="sr-only">Loading workspace…</span>
			<div className="skeleton" />
			<div className="skeleton" />
		</div>
	);
}
export function Failure({ retry }: { retry: () => void }) {
	return (
		<div className="card between" role="alert">
			<p>Couldn’t load jobs. Check your local API and try again.</p>
			<button className="btn" type="button" onClick={retry}>
				Retry
			</button>
		</div>
	);
}
