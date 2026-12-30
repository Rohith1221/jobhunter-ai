import { existsSync } from "node:fs";
if (existsSync(new URL("./seed.local.ts", import.meta.url))) {
	const modulePath = "./seed.local.ts";
	await import(modulePath);
} else {
	console.info(
		"Copy seed.example.ts to seed.local.ts and customize it to seed a profile.",
	);
}
