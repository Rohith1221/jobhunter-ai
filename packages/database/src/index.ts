import { PrismaClient } from "../generated/client";
export const db = new PrismaClient({ log: [] });
export async function checkDatabase() {
	await db.$queryRaw`SELECT 1`;
}
