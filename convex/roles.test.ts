// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
// The first test loads every Convex module, which can pass 5s while the whole suite runs.
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

describe("setRole", () => {
	it("refuses the Owner, whose role comes from the environment", async () => {
		const t = convexTest(schema, modules);
		await expect(
			t.mutation(api.roles.setRole, { secret, actor_osu_id: OWNER, osu_id: OWNER, role: "admin" })
		).rejects.toThrow(expect.objectContaining({ data: expect.objectContaining({ status: 409 }) }));
		expect(await t.run((ctx) => ctx.db.query("roles").collect())).toEqual([]);
	});
});
