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
	it("links an approved message to the skin's page", () => {
		const m = message({ skin_id: "s1" as Id<"skins"> });
		expect(messageText(m, english)).toEqual({ title: "Approved: Rafis Blue", href: "/skins/s1" });
	});

	it("gives a declined message the reason as its body", () => {
		const m = message({ kind: "skin_request_declined", reason: "Broken download link" });
		expect(messageText(m, english)).toEqual({
			title: "Declined: Rafis Blue",
			body: "Broken download link"
		});
	});

	it("leaves a declined message with no reason without a body", () => {
		const m = message({ kind: "skin_request_declined" });
		expect(messageText(m, english)).toEqual({ title: "Declined: Rafis Blue" });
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
