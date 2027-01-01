import { describe, expect, it } from "vitest";
import { load as loadPlayer } from "./players/[id]/+page";
import { load as loadSkin } from "./skins/[id]/+page";

const open = (load: unknown, status: number, body: unknown) => {
	const asked: string[] = [];
	const result = (load as (event: unknown) => Promise<{ item: unknown }>)({
		params: { id: "x1" },
		depends: (key: string) => asked.push(key),
		fetch: async (url: string) => {
			asked.push(url);
			return new Response(JSON.stringify(body), { status });
		}
	});
	return { result, asked };
};

describe.each([
	["player", loadPlayer, "/api/dashboard/players/x1"],
	["skin", loadSkin, "/api/dashboard/skins/x1"]
])("opening a %s in the editor", (_what, load, url) => {
	it("fetches that one, and again after a save", async () => {
		const { result, asked } = open(load, 200, { name: "it" });
		expect(await result).toEqual({ item: { name: "it" } });
		expect(asked).toEqual(["app:dashboard-item", url]);
	});

	// 404: the editor says it's gone. 403: the layout shows "no access" over it.
	it.each([404, 403])("a %i isn't an error page", async (status) => {
		expect(await open(load, status, { message: "no" }).result).toEqual({ item: null });
	});

	it("any other failure is", async () => {
		await expect(open(load, 500, { message: "down" }).result).rejects.toMatchObject({
			status: 500,
			body: { message: "down" }
		});
	});
});
