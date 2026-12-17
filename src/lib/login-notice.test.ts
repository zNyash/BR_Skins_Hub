import { describe, expect, it } from "vitest";
import { decodeNotice, encodeNotice, noticeFor } from "./login-notice";

const DAY = 24 * 60 * 60 * 1000;

describe("noticeFor", () => {
	it("says nothing when the login went as usual", () => {
		expect(noticeFor({ session: true, outcome: "existing_player" })).toBeNull();
		expect(noticeFor({ session: true, outcome: "created", player_osu_id: 1 })).toBeNull();
		expect(noticeFor({ session: true, outcome: "deleted_by_staff" })).toBeNull();
	});

	it("explains why no page was made", () => {
		expect(noticeFor({ session: true, outcome: "no_page_checks", problem: "not_br" })).toEqual({
			kind: "checks"
		});
		expect(noticeFor({ session: true, outcome: "no_page_paused" })).toEqual({ kind: "paused" });
		expect(noticeFor({ session: true, outcome: "no_page_capped" })).toEqual({ kind: "capped" });
		expect(noticeFor({ session: false, outcome: "blocked_paused" })).toEqual({
			kind: "logins_paused"
		});
	});

	it("gives a self-deleted page 30 days to come back", () => {
		expect(noticeFor({ session: true, outcome: "self_deleted", deleted_at: 1000 })).toEqual({
			kind: "self_deleted",
			until: 1000 + 30 * DAY
		});
	});
});

describe("decodeNotice", () => {
	it("reads back what encodeNotice wrote", () => {
		const notice = { kind: "self_deleted", until: 5 } as const;
		expect(decodeNotice(encodeNotice(notice))).toEqual(notice);
	});

	it("drops anything malformed", () => {
		expect(decodeNotice("garbage")).toBeNull();
		expect(decodeNotice(JSON.stringify({ kind: "nope" }))).toBeNull();
		expect(decodeNotice(undefined)).toBeNull();
	});
});
