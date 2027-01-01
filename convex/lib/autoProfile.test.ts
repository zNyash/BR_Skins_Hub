import { describe, expect, it } from "vitest";
import { accountProblem, type OsuAccount } from "./autoProfile";
import { DAY_MS } from "./time";

const NOW = Date.UTC(2026, 11, 17);
const months = (counts: number[]) =>
	counts.map((count, i) => ({ start_date: `2025-${String(i + 1).padStart(2, "0")}-01`, count }));

const passing: OsuAccount = {
	country_code: "BR",
	is_bot: false,
	is_restricted: false,
	join_date: new Date(NOW - 2 * 365 * DAY_MS).toISOString(),
	play_time: 72_000,
	monthly_playcounts: months([1, 1, 1, 1, 1, 1])
};

describe("accountProblem", () => {
	it("passes a long-time Brazilian player", () => {
		expect(accountProblem(passing, NOW)).toBeNull();
	});

	it("needs the BR flag", () => {
		expect(accountProblem({ ...passing, country_code: "PT" }, NOW)).toBe("not_br");
	});

	it("turns away bots and restricted accounts", () => {
		expect(accountProblem({ ...passing, is_bot: true }, NOW)).toBe("bot_or_restricted");
		expect(accountProblem({ ...passing, is_restricted: true }, NOW)).toBe("bot_or_restricted");
	});

	it("needs an account at least a year old", () => {
		const joined = (days: number) => new Date(NOW - days * DAY_MS).toISOString();
		expect(accountProblem({ ...passing, join_date: joined(364) }, NOW)).toBe("too_new");
		expect(accountProblem({ ...passing, join_date: joined(365) }, NOW)).toBeNull();
		expect(accountProblem({ ...passing, join_date: "not a date" }, NOW)).toBe("too_new");
	});

	it("needs 20 hours played", () => {
		expect(accountProblem({ ...passing, play_time: 71_999 }, NOW)).toBe("too_little_play");
		expect(accountProblem({ ...passing, play_time: null }, NOW)).toBe("too_little_play");
	});

	it("needs plays in 6 different months", () => {
		const fiveReal = months([1, 1, 1, 1, 1, 0]);
		expect(accountProblem({ ...passing, monthly_playcounts: fiveReal }, NOW)).toBe(
			"too_few_months"
		);
		expect(accountProblem({ ...passing, monthly_playcounts: null }, NOW)).toBe("too_few_months");
	});
});
