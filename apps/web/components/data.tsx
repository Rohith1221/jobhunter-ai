"use client";
import type { Listing } from "@jh/shared";
import { useEffect, useState } from "react";
import { read, toast, useLocal, write } from "./ui";
export type Job = Listing;
export const types = {
	greenhouse: "Greenhouse",
	lever: "Lever",
	career: "Career page",
	manual: "Manual entry",
};
export type Source = keyof typeof types;
export type Run = {
	time: number;
	ms: number;
	source: Source;
	name: string;
	board?: string;
	processed?: number;
	skipped?: number;
	duplicates?: number;
	error?: string;
};
export const date = (s: string | null) =>
	s
		? new Date(s).toLocaleDateString(undefined, {
				month: "short",
				day: "numeric",
				year: "numeric",
				timeZone: "UTC",
			})
		: "Unknown";
type Page = { items: Job[]; total: number };
export function useJobs(query = "", collect = false, find = "") {
	const [tick, refresh] = useState(0),
		[state, set] = useState<{ key: string; page?: Page; failed?: boolean }>({
			key: "",
		});
	const key = [query, collect, find, tick].join("|");
	useEffect(() => {
		const controller = new AbortController();
		async function run() {
			const params = new URLSearchParams(query);
			const get = async () => {
				const r = await fetch("/api/jobs?" + params, {
					signal: controller.signal,
				});
				if (!r.ok) throw Error();
				return (await r.json()) as Page;
			};
			const first = await get();
			if (collect) {
				for (let i = 2; i <= Math.ceil(first.total / 20); i++) {
					if (find && first.items.some((j) => j.id === find)) break;
					params.set("page", String(i));
					const result = await get();
					first.items.push(...result.items);
				}
				first.items = [...new Map(first.items.map((j) => [j.id, j])).values()];
			}
			if (!controller.signal.aborted) set({ key, page: first });
		}
		run().catch(() => {
			if (!controller.signal.aborted) set({ key, failed: true });
		});
		return () => controller.abort();
	}, [key, query, collect, find]);
	return {
		...(state.key === key ? state : {}),
		retry: () => refresh(tick + 1),
	};
}
export function useMarks(key = "saved") {
	const [ids, set] = useLocal<string[]>(key, []);
	function toggle(id: string) {
		const prev = read<string[]>(key, []),
			has = prev.includes(id);
		if (set(has ? prev.filter((x) => x !== id) : [id, ...prev]))
			toast(
				key === "saved"
					? has
						? "Removed from saved"
						: "Saved on this device"
					: has
						? "Restored job"
						: "Hidden on this device",
				() => write(key, prev),
			);
	}
	return { ids, toggle };
}
export function useCounts() {
	const [counts, set] = useState<Partial<Record<Source, Page>>>({});
	const [error, fail] = useState(false);
	useEffect(() => {
		const c = new AbortController();
		Promise.all(
			(Object.keys(types) as Source[]).map(async (source) => {
				const r = await fetch("/api/jobs?source=" + source, {
					signal: c.signal,
				});
				if (!r.ok) throw Error();
				const page: Page = await r.json();
				return [source, { ...page, items: page.items.slice(0, 1) }];
			}),
		)
			.then((rows) => set(Object.fromEntries(rows)))
			.catch(() => {
				if (!c.signal.aborted) fail(true);
			});
		return () => c.abort();
	}, []);
	return { counts, error };
}
