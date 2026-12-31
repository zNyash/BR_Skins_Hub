import { beforeEach, describe, expect, it, vi } from "vitest";

const { login, details } = vi.hoisted(() => ({ login: vi.fn(), details: vi.fn() }));
vi.mock("osu-api-extended", () => ({ auth: { login }, v2: { users: { details } } }));
vi.mock("$env/static/private", () => ({ OSU_CLIENT_ID: "1", OSU_CLIENT_SECRET: "secret" }));
vi.mock("$lib/i18n/server", () => ({ tRequest: () => (key: string) => key }));

const DAY_S = 24 * 60 * 60;

describe("fetchOsuProfile", () => {
	beforeEach(() => {
		vi.resetModules();
		vi.useFakeTimers();
		login.mockReset().mockResolvedValue({ access_token: "token", expires_in: DAY_S });
		details.mockReset().mockResolvedValue({ id: 1, username: "x" });
		vi.spyOn(console, "error").mockImplementation(() => {});
		return () => vi.useRealTimers();
	});

	it("logs in to osu! once for several players", async () => {
		const { fetchOsuProfile } = await import("./osu");
		await fetchOsuProfile(1);
		await fetchOsuProfile(2);
		expect(login).toHaveBeenCalledTimes(1);
		expect(details).toHaveBeenLastCalledWith({ user: 2, key: "id" }, { authKey: "token" });
	});

	it("logs in again before the token runs out", async () => {
		const { fetchOsuProfile } = await import("./osu");
		await fetchOsuProfile(1);
		vi.advanceTimersByTime(DAY_S * 1000 - 1000);
		await fetchOsuProfile(1);
		expect(login).toHaveBeenCalledTimes(2);
	});

	it("tries a new login after one fails", async () => {
		const { fetchOsuProfile } = await import("./osu");
		login.mockRejectedValueOnce(new Error("down"));
		await expect(fetchOsuProfile(1)).rejects.toMatchObject({ status: 502 });
		expect((await fetchOsuProfile(1)).username).toBe("x");
	});

	it("drops the token when a request fails, in case osu! revoked it", async () => {
		const { fetchOsuProfile } = await import("./osu");
		details.mockRejectedValueOnce(new Error("401"));
		await expect(fetchOsuProfile(1)).rejects.toMatchObject({ status: 502 });
		await fetchOsuProfile(1);
		expect(login).toHaveBeenCalledTimes(2);
	});
});
