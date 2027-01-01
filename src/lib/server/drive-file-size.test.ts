import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { driveFileSize } from "./drive";

vi.mock("$lib/i18n/server", () => ({ tRequest: () => (key: string) => key }));
vi.mock("$env/dynamic/private", () => ({
	env: {
		GOOGLE_CLIENT_ID: "cid",
		GOOGLE_CLIENT_SECRET: "secret",
		GOOGLE_REFRESH_TOKEN: "rt",
		GOOGLE_DRIVE_FOLDER_ID: "SKINS"
	}
}));

// The Drive client keeps the fetch it was created with, so one stub serves every test.
const { google } = vi.hoisted(() => {
	const google = vi.fn<typeof fetch>();
	vi.stubGlobal("fetch", google);
	return { google };
});

const link = (id: string) => `https://drive.google.com/file/d/${id}/view`;
const token = () => Response.json({ access_token: "AT", expires_in: 3600 });
const isToken = (input: unknown) => String(input).startsWith("https://oauth2.googleapis.com");

/** Like a real fetch that gets no answer: it only ends when its signal aborts. */
const silent = (init?: RequestInit) =>
	new Promise<Response>((_, reject) => {
		init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
	});

beforeEach(() => {
	google.mockReset();
	vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe("driveFileSize", () => {
	// Runs first: once a token is cached, no test can leave its request unanswered.
	it("gives up after 2 s when the token request never answers", async () => {
		const real = AbortSignal.timeout.bind(AbortSignal);
		const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementation(() => real(20));
		google.mockImplementation((_, init) => silent(init));

		await expect(driveFileSize(link("no-token"))).resolves.toBeNull();
		expect(timeout).toHaveBeenCalledWith(2000);
	});

	it("gives up when the file request never answers", async () => {
		const real = AbortSignal.timeout.bind(AbortSignal);
		vi.spyOn(AbortSignal, "timeout").mockImplementation(() => real(20));
		google.mockImplementation(async (input, init) => (isToken(input) ? token() : silent(init)));

		await expect(driveFileSize(link("no-file"))).resolves.toBeNull();
	});

	it("asks for a missing file once an hour", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		google.mockImplementation(async (input) =>
			isToken(input) ? token() : new Response("no", { status: 404 })
		);
		const asked = () => google.mock.calls.filter(([input]) => !isToken(input)).length;

		await expect(driveFileSize(link("gone"))).resolves.toBeNull();
		vi.advanceTimersByTime(59 * 60 * 1000);
		await expect(driveFileSize(link("gone"))).resolves.toBeNull();
		expect(asked()).toBe(1);

		vi.advanceTimersByTime(2 * 60 * 1000);
		await driveFileSize(link("gone"));
		expect(asked()).toBe(2);
	});
});
