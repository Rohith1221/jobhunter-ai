import { readiness } from "@jh/shared";
import Link from "next/link";
import { Preferences } from "../../components/preview";
export const dynamic = "force-dynamic";
export default async function Settings() {
	let data: ReturnType<typeof readiness.parse> | undefined;
	try {
		const r = await fetch(
			"http://127.0.0.1:" + (process.env.API_PORT ?? 4000) + "/health/ready",
			{ cache: "no-store", signal: AbortSignal.timeout(3200) },
		);
		if (r.ok || r.status === 503) data = readiness.parse(await r.json());
	} catch {
		data = undefined;
	}
	return (
		<div className="stack max-w-4xl mx-auto">
			<Preferences />
			<section className="card" id="status">
				<div className="between">
					<h2>System Status</h2>
					<Link
						className="textlink"
						href={"/settings?t=" + Date.now() + "#status"}
					>
						Refresh
					</Link>
				</div>
				{Object.entries({
					"Fastify API": !!data,
					PostgreSQL: data?.database,
					Redis: data?.redis,
				}).map(([name, ok]) => (
					<div key={name} className="between line">
						{name}
						<span className={ok ? "tag on" : "tag"}>
							{ok ? "Online" : ok === false ? "Unavailable" : "Unknown"}
						</span>
					</div>
				))}
			</section>
		</div>
	);
}
