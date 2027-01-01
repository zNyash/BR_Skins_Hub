// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const owner = { secret, actor_osu_id: OWNER };
const line = { key: "a.b", locale: "pt" as const };
const repo = { english: "Save", base_en: "Save", base_pt: "Salvar" };

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

describe("markSent", () => {
	it("marks the text that was sent", async () => {
		const t = convexTest(schema, modules);
		await t.mutation(api.translations.save, { ...owner, ...line, ...repo, text: "Guardar" });
		await t.mutation(api.translations.markSent, { ...owner, sent: [{ ...line, text: "Guardar" }] });
		expect(await t.query(api.translations.fixes, owner)).toEqual([
			{ ...line, text: "Guardar", base_en: "Save", base_pt: "Salvar", sent_text: "Guardar" }
		]);
	});

	it("leaves a line alone that was edited or reset while publishing", async () => {
		const t = convexTest(schema, modules);
		await t.mutation(api.translations.save, { ...owner, ...line, ...repo, text: "Newer" });
		await t.mutation(api.translations.markSent, {
			...owner,
			sent: [
				{ ...line, text: "Guardar" },
				{ key: "gone", locale: "pt", text: "x" }
			]
		});
		const [fix] = await t.query(api.translations.fixes, owner);
		expect(fix.sent_text).toBeUndefined();
	});
});
