import { beforeEach, describe, expect, it, vi } from "vitest";
import { createOwnPage } from "./own-page.svelte";

const { request, fakePage } = vi.hoisted(() => ({
	request: vi.fn(),
	fakePage: { data: {} as Record<string, unknown> }
}));
vi.mock("$app/state", () => ({ page: fakePage }));
vi.mock("$lib/api", () => ({ request }));

const player = { name: "Me", osu_id: 7, disabled_at: 5, skins: [] };
const fetched = { name: "Fetched", links: [] };

const onProfile = () => ({ user: { osu_id: 7 }, player, page_look: {} });
const elsewhere = () => ({ user: { osu_id: 7 } });

beforeEach(() => {
	request.mockReset().mockResolvedValue(fetched);
	fakePage.data = elsewhere();
});

describe("createOwnPage", () => {
	it("uses the profile's player on your own profile, without a request", async () => {
		fakePage.data = onProfile();
		const ownPage = createOwnPage();
		await ownPage.load();
		expect(ownPage.value).toEqual({ name: "Me", links: [], disabled_at: 5 });
		expect(request).not.toHaveBeenCalled();
	});

	it("fetches anywhere else", async () => {
		const ownPage = createOwnPage();
		await ownPage.load();
		expect(request).toHaveBeenCalledWith("/api/me/page");
		expect(ownPage.value).toEqual(fetched);
	});

	it("says it failed until a load works", async () => {
		request.mockRejectedValueOnce(new Error("offline"));
		const ownPage = createOwnPage();
		await ownPage.load();
		expect(ownPage.failed).toBe(true);
		await ownPage.load();
		expect(ownPage.failed).toBe(false);
		expect(ownPage.value).toEqual(fetched);
	});

	it("keeps the old value when a reload fails", async () => {
		const ownPage = createOwnPage();
		await ownPage.load();
		request.mockRejectedValueOnce(new Error("offline"));
		await ownPage.reload();
		expect(ownPage.value).toEqual(fetched);
		expect(ownPage.failed).toBe(false);
	});

	it("reloads only what was loaded before", async () => {
		await createOwnPage().reload();
		expect(request).not.toHaveBeenCalled();
	});

	it("keeps the newer answer when an older one arrives late", async () => {
		let answerFirst: (value: unknown) => void = () => {};
		request.mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)));
		const ownPage = createOwnPage();
		const first = ownPage.load();
		await ownPage.load();
		answerFirst({ name: "Stale", links: [] });
		await first;
		expect(ownPage.value).toEqual(fetched);
	});
});
