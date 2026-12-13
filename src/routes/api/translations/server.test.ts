import { describe, expect, it, vi } from "vitest";
import { en, pt } from "$lib/i18n/dict";
import { PUT } from "./+server";

const { mocks } = vi.hoisted(() => ({ mocks: { mutateAsServer: vi.fn(async () => null) } }));
vi.mock("$lib/server/convex", () => ({ mutateAsServer: mocks.mutateAsServer }));

const put = (body: unknown) =>
	PUT({
		locals: { user: { osu_id: 7, role: null, translator: true } },
		request: new Request("http://x", { method: "PUT", body: JSON.stringify(body) })
	} as never);

describe("PUT /api/translations", () => {
	it("sends the repo lines and the session's id, whatever the body says", async () => {
		const key = "errors.not_found";
		const res = await put({
			key,
			locale: "pt",
			text: "Sumiu",
			english: "forged",
			base_en: "forged",
			actor_osu_id: 1
		});
		expect(res.status).toBe(204);
		expect(mocks.mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			key,
			locale: "pt",
			text: "Sumiu",
			english: en[key].text,
			base_en: en[key].text,
			base_pt: pt[key],
			actor_osu_id: 7
		});
	});

	it("rejects a key the site doesn't have", async () => {
		await expect(put({ key: "gone.key", locale: "pt", text: "x" })).rejects.toMatchObject({
			status: 400
		});
	});
});
