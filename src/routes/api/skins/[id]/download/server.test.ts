import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./+server";

const { mutateAsServer } = vi.hoisted(() => ({ mutateAsServer: vi.fn(async () => null) }));
vi.mock("$lib/server/convex", () => ({ mutateAsServer }));

const HOUR = 60 * 60 * 1000;
// The in-memory limiters live as long as the module, so each test is a new visitor.
let visitors = 0;
let ip: string;

/** One click on Download; returns whether it counted, and the cookie call. */
async function download(id: string, { cookie = false } = {}) {
	const set = vi.fn();
	const res = await POST({
		params: { id },
		url: new URL(`http://x/api/skins/${id}/download`),
		cookies: { get: () => (cookie ? "1" : undefined), set },
		getClientAddress: () => ip
	} as never);
	return { counted: (await res.json()).counted as boolean, set };
}

describe("POST /api/skins/[id]/download", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		mutateAsServer.mockClear();
		ip = `10.0.0.${++visitors}`;
	});
	afterEach(() => vi.useRealTimers());

	it("counts the first download and locks that skin for an hour", async () => {
		const { counted, set } = await download("a");
		expect(counted).toBe(true);
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), { id: "a" });
		expect(set).toHaveBeenCalledWith(
			"download_counted",
			"1",
			expect.objectContaining({ path: "/api/skins/a/download", maxAge: 3600, httpOnly: true })
		);
	});

	it("doesn't count again with the cookie, even on another server or IP", async () => {
		expect((await download("a", { cookie: true })).counted).toBe(false);
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it("doesn't count quick repeats sent without the cookie", async () => {
		const clicks = await Promise.all([download("a"), download("a"), download("a")]);
		expect(clicks.map((c) => c.counted)).toEqual([true, false, false]);
		expect(mutateAsServer).toHaveBeenCalledTimes(1);
	});

	it("counts again after an hour, however many clicks came in between", async () => {
		await download("a");
		vi.advanceTimersByTime(HOUR - 1000);
		expect((await download("a")).counted).toBe(false);
		vi.advanceTimersByTime(1001);
		expect((await download("a")).counted).toBe(true);
	});

	it("locks each skin on its own", async () => {
		await download("a");
		expect((await download("b")).counted).toBe(true);
	});
});
