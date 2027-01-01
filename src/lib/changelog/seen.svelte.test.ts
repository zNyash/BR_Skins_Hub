import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHANGELOG_SEEN_KEY, changelogSeen, followChangelogSeen } from "./seen.svelte";

const NEWEST = "2026-12-20";
let stopFollowing: (() => void) | undefined;

beforeEach(() => localStorage.clear());
afterEach(() => {
	stopFollowing?.();
	stopFollowing = undefined;
	vi.restoreAllMocks();
	localStorage.clear();
});

describe("changelogSeen", () => {
	it("does not report new updates before it starts following storage", () => {
		expect(changelogSeen.hasNew(NEWEST)).toBe(false);
	});

	it.each([
		{ saved: null, hasNew: true },
		{ saved: "2026-12-17", hasNew: true },
		{ saved: "garbage", hasNew: true },
		{ saved: NEWEST, hasNew: false },
		{ saved: "2027-01-01", hasNew: false }
	])("compares the saved date $saved", ({ saved, hasNew }) => {
		if (saved) localStorage.setItem(CHANGELOG_SEEN_KEY, saved);
		stopFollowing = followChangelogSeen();
		expect(changelogSeen.hasNew(NEWEST)).toBe(hasNew);
	});

	it("does not show the dot when storage is blocked", () => {
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
			throw new Error("blocked");
		});
		stopFollowing = followChangelogSeen();
		expect(changelogSeen.hasNew(NEWEST)).toBe(false);
	});

	it("saves the opened date and clears the dot", () => {
		stopFollowing = followChangelogSeen();

		changelogSeen.mark(NEWEST);

		expect(localStorage.getItem(CHANGELOG_SEEN_KEY)).toBe(NEWEST);
		expect(changelogSeen.hasNew(NEWEST)).toBe(false);
	});

	it("keeps a newer saved date when asked to mark an older one", () => {
		localStorage.setItem(CHANGELOG_SEEN_KEY, "2027-01-01");
		stopFollowing = followChangelogSeen();

		changelogSeen.mark(NEWEST);

		expect(localStorage.getItem(CHANGELOG_SEEN_KEY)).toBe("2027-01-01");
		expect(changelogSeen.hasNew(NEWEST)).toBe(false);
	});

	it("updates from a storage event in another tab", () => {
		localStorage.setItem(CHANGELOG_SEEN_KEY, "2026-12-17");
		stopFollowing = followChangelogSeen();
		expect(changelogSeen.hasNew(NEWEST)).toBe(true);

		localStorage.setItem(CHANGELOG_SEEN_KEY, NEWEST);
		window.dispatchEvent(
			new StorageEvent("storage", {
				key: CHANGELOG_SEEN_KEY,
				oldValue: "2026-12-17",
				newValue: NEWEST
			})
		);

		expect(changelogSeen.hasNew(NEWEST)).toBe(false);
	});
});
