import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const base = "http://127.0.0.1:3101";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1440, height: 960 } });
p.setDefaultTimeout(12000);
const errors = [];
p.on("response", (r) => {
	if (r.status() >= 400) console.log(r.status(), r.url());
});
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (msg) => {
	if (
		msg.type() === "error" &&
		!msg.text().includes("503 (Service Unavailable)")
	)
		errors.push(msg.text().slice(0, 160));
});
await p.route("**/api/jobs*", (route) =>
	route.fulfill({ json: { total: 0, items: [] } }),
);
await p.addInitScript(() => {
	window.stats = { cls: 0 };
	new PerformanceObserver((l) => {
		for (const e of l.getEntries()) window.stats.lcp = e.startTime;
	}).observe({ type: "largest-contentful-paint", buffered: true });
	new PerformanceObserver((l) => {
		for (const e of l.getEntries())
			if (!e.hadRecentInput) window.stats.cls += e.value;
	}).observe({ type: "layout-shift", buffered: true });
});
const go = async (path) => {
	const res = await p.goto(base + "/" + path);
	assert.equal(res.status(), 200);
	await p.locator("main h1").first().waitFor();
	await p.waitForTimeout(160);
};
const size = async (width) =>
	p.setViewportSize({ width, height: width < 768 ? 850 : 960 });
const snap = async (name) => {
	await p.waitForTimeout(250);
	await p.screenshot({
		path: ".temp/visual/" + name + ".png",
		fullPage: name !== "mobile",
	});
};
const click = async (name) =>
	p.getByRole("button", { name, exact: true }).first().click();
mkdirSync(".temp/visual", { recursive: true });
try {
	await go("");
	await snap("desktop");
	console.log(
		"home",
		await p.evaluate(() => [
			window.stats,
			getComputedStyle(document.body).fontFamily,
			performance.getEntriesByType("navigation")[0].responseStart,
		]),
	);
	await click("Toggle sidebar");
	await p.reload();
	await p.locator(".mini").waitFor();
	await click("Toggle sidebar");
	await p.keyboard.press("Control+k");
	await p.locator("dialog input").fill("xyz");
	await p.keyboard.press("Escape");
	await p.locator("dialog").waitFor({ state: "hidden" });
	await p.locator("main a.primary").click();
	await p.waitForURL("**/sources/new");
	await p.goBack();
	await p.waitForURL(base + "/");
	await p.goForward();
	await p.waitForURL("**/sources/new");
	await snap("sources");
	await go("appearance");
	await p.locator(".capitalize").nth(1).click();
	await go("");
	assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
	await snap("dark");
	await go("appearance");
	await p.locator(".capitalize").first().click();
	for (const path of [
		"",
		"jobs",
		"saved",
		"sources",
		"sources/new",
		"sources/history",
		"settings",
		"appearance",
		"analytics",
		"matches",
		"hiring-feed",
		"applications",
		"recruiters",
		"outreach",
		"follow-ups",
		"automations",
		"integrations/telegram",
		"profile",
	]) {
		await go(path);
		if (path === "settings")
			assert.equal(await p.getByText("Online", { exact: true }).count(), 3);
		for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
			await size(width);
			await p.waitForTimeout(55);
			const over = await p.evaluate(
				() => document.documentElement.scrollWidth - innerWidth,
			);
			if (over > 1)
				errors.push([
					path,
					width,
					over,
					await p.evaluate(() =>
						[...document.querySelectorAll("body *")]
							.filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
							.slice(0, 4)
							.map((e) => e.className),
					),
				]);
			if (width === 390 && !path) await snap("mobile");
		}
		console.log("checked", path);
	}
	await size(375);
	await go("jobs");
	await click("Filters");
	await p.getByLabel("Location", { exact: true }).fill("test");
	await click("Show jobs");
	await p.waitForURL("**/*location=test*");
	await click("More");
	await p.locator("dialog").waitFor();
	await p.keyboard.press("Escape");
	await size(1440);
	await go("sources/new?type=manual");
	await click("Continue");
	assert.equal((await p.locator("input:invalid").count()) > 0, true);
	console.log("validation and navigation passed", errors);
	const fixture = {
		id: "fixture",
		company: { name: "Example · Test fixture" },
		title: "Backend Engineer",
		location: "Remote",
		details: { workMode: "Remote" },
		url: "https://example.org/",
		description: "Browser test only",
		source: "manual",
		active: true,
		lastDiscoveredAt: "2026-01-01",
		publishedAt: null,
	};
	let ok = false;
	await p.route("**/api/jobs*", (route) =>
		route.fulfill({
			json: ok ? { total: 1, items: [fixture] } : {},
			status: ok ? 200 : 503,
		}),
	);
	await p.getByLabel("Company name").fill("Example · Test fixture");
	await p.getByLabel("Original job URL").fill("https://example.org/test");
	await p.getByLabel("Job title").fill("Test job");
	await p.getByLabel("Location", { exact: true }).fill("India");
	await p.getByLabel("Job description").fill("Test only");
	await click("Continue");
	await click("Continue");
	await click("Confirm import");
	await p
		.getByRole("alert")
		.filter({ hasText: "Service unavailable" })
		.waitFor();
	await p.goto(base + "/jobs");
	await p.getByText(/Couldn’t load/).waitFor();
	ok = true;
	await click("Retry");
	await p.locator(".listing").waitFor();
	await snap("test-list");
	await p.locator(".listing button").click();
	await go("saved");
	await p.locator(".listing").waitFor();
	await size(375);
	await p.locator(".listing a").click();
	await p.locator("main .detail").first().waitFor();
	await p.goBack();
	await p.locator(".listing").waitFor();
	assert.deepEqual(
		errors.filter(
			(e) => typeof e !== "string" || !e.includes("503 (Service Unavailable)"),
		),
		[],
	);
	console.log("fixture flows passed");
} finally {
	console.log("errors", errors);
	await b.close();
}
