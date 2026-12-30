async function proxy(req: Request) {
	const host = req.headers.get("host");
	if (!host || !/^(127\.0\.0\.1|localhost):3101$/.test(host))
		return new Response(null, { status: 403 });
	const post = req.method === "POST";
	if (
		post &&
		(req.headers.get("origin") !== "http://" + host ||
			req.headers.get("content-type") !== "application/json")
	)
		return new Response(null, { status: 403 });
	try {
		const result = await fetch(
			"http://127.0.0.1:" +
				(process.env.API_PORT ?? 4000) +
				"/jobs" +
				new URL(req.url).search,
			{
				method: req.method,
				headers: { "content-type": "application/json" },
				body: post ? await req.text() : undefined,
				cache: "no-store",
				signal: AbortSignal.timeout(80000),
			},
		);
		return Response.json(await result.json(), { status: result.status });
	} catch {
		return Response.json({ error: "API unavailable" }, { status: 503 });
	}
}

export { proxy as GET, proxy as POST };
