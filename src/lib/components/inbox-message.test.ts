import { describe, expect, it } from "vitest";
import type { Doc, Id } from "$convex/_generated/dataModel";
import { english } from "$lib/i18n/english";
import { messageText } from "./inbox-message";

const message = (over: Partial<Doc<"inbox">>): Doc<"inbox"> => ({
	_id: "m1" as Id<"inbox">,
	_creationTime: 0,
	osu_id: 1,
	kind: "skin_request_approved",
	skin_name: "Rafis Blue",
	created_at: 0,
	...over
});

describe("messageText", () => {
	it("gives a declined message the reason as its body", () => {
		const m = message({ kind: "skin_request_declined", reason: "Broken download link" });
		expect(messageText(m, english)).toEqual({
			title: "Declined: Rafis Blue",
			body: "Broken download link"
		});
	});
});

describe("messageText for sign-ups", () => {
	it("points a new player at their page", () => {
		const m = message({ kind: "profile_created", skin_name: undefined, osu_id: 42 });
		expect(messageText(m, english)).toMatchObject({ href: "/player/42" });
		expect(messageText(m, english).title).toBeTruthy();
	});

	it("points the Owner at the dashboard when the cap is hit", () => {
		const m = message({ kind: "signup_cap_reached", skin_name: undefined });
		expect(messageText(m, english)).toMatchObject({ href: "/dashboard" });
		expect(messageText(m, english).title).toBeTruthy();
	});
});

describe("messageText for reports", () => {
	it("says a report was resolved, with the handler's note", () => {
		const m = message({
			kind: "report_resolved",
			skin_name: undefined,
			target_name: "Cookiezi",
			reason: "Fixed the link"
		});
		expect(messageText(m, english)).toEqual({
			title: "Your report about Cookiezi was resolved",
			body: "Fixed the link"
		});
	});

	it("falls back to a generic line when the target is gone", () => {
		const m = message({ kind: "report_dismissed", skin_name: undefined });
		expect(messageText(m, english)).toEqual({ title: "Your report was dismissed" });
	});
});
