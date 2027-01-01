import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./+server";

const { fetchOsuPage } = vi.hoisted(() => ({ fetchOsuPage: vi.fn(async () => "") }));
vi.mock("$lib/server/osu", () => ({ fetchOsuPage }));

const event = (user?: { osu_id: number }, query = "") =>
	({ locals: { user, dict: {} }, url: new URL(`http://x/api/me/osu-page${query}`) }) as never;

describe("/api/me/osu-page", () => {
	beforeEach(() => fetchOsuPage.mockReset());

	it("needs a session", async () => {
		await expect(GET(event())).rejects.toMatchObject({ status: 401 });
		expect(fetchOsuPage).not.toHaveBeenCalled();
	});

	it("reads the session's own page, whatever the query says", async () => {
		fetchOsuPage.mockResolvedValue("[centre]a[/centre]\n\n[centre]b[/centre]");
		const res = await GET(event({ osu_id: 7 }, "?osu_id=999"));
		expect(fetchOsuPage).toHaveBeenCalledWith(7);
		expect(await res.json()).toEqual({ raw: "[centre]a[/centre]\n[br]\n[centre]b[/centre]" });
	});

	it("lets each person import 3 times a minute, whatever address they come from", async () => {
		fetchOsuPage.mockResolvedValue("hi");
		for (let i = 0; i < 3; i++) await GET(event({ osu_id: 8 }));
		await expect(GET(event({ osu_id: 8 }))).rejects.toMatchObject({ status: 429 });
		expect(fetchOsuPage).toHaveBeenCalledTimes(3);
		await expect(GET(event({ osu_id: 9 }))).resolves.toBeDefined();
	});

	it("answers 404 when the osu! page is empty", async () => {
		fetchOsuPage.mockResolvedValue("  \n");
		await expect(GET(event({ osu_id: 7 }))).rejects.toMatchObject({ status: 404 });
	});
});
