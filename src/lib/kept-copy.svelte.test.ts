import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { clearKeptCopies, expireCopy, keepCopy, type KeptCopy } from "./kept-copy.svelte";

const URL = "/api/list";
const ME = 1;

type List = string[];
type Fetch = typeof globalThis.fetch;
// A second copy of the same url knows nothing of the first: it stands for a reopened tab.
const openTab = () => keepCopy<List>(URL);

const answers = (body: unknown, status = 200) =>
	vi.fn<Fetch>(async () => new Response(JSON.stringify(body), { status }));
const neverAnswers = () => vi.fn<Fetch>(() => new Promise(() => {}));

/** A fetch answered when the test says so: `answer(0, list)` answers the first request. */
function answeredByHand() {
	const waiting: ((list: List) => void)[] = [];
	const fetch = vi.fn<Fetch>(
		() =>
			new Promise((resolve) => waiting.push((list) => resolve(new Response(JSON.stringify(list)))))
	);
	return { fetch, answer: (request: number, list: List) => waiting[request](list) };
}

const storedEntries = async () => (await caches.open("brskins:kept")).keys();
const stored = () => expect.poll(async () => (await storedEntries()).length);
const pause = () => new Promise((resolve) => setTimeout(resolve, 30));

/** A tab that has the list, with its copy already stored. */
async function tabWith(list: List): Promise<KeptCopy<List>> {
	const tab = openTab();
	await tab.open(ME, answers(list));
	await stored().toBe(1);
	return tab;
}

const secondsLater = (seconds: number) => vi.setSystemTime(Date.now() + seconds * 1000);

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ["Date"] });
	await clearKeptCopies();
});
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

test("the first open waits for the data", async () => {
	const tab = openTab();
	const { fetch, answer } = answeredByHand();
	let opened = false;
	const opening = tab.open(ME, fetch).then(() => (opened = true));
	await expect.poll(() => fetch.mock.calls.length).toBe(1);
	expect(opened).toBe(false);

	answer(0, ["a"]);
	await opening;
	expect(tab.value).toEqual(["a"]);
});

test("a failed first open throws its status, and the next one tries again", async () => {
	const tab = openTab();
	await expect(tab.open(ME, answers({ message: "down" }, 500))).rejects.toMatchObject({
		status: 500,
		body: { message: "down" }
	});
	await tab.open(ME, answers(["a"]));
	expect(tab.value).toEqual(["a"]);
});

test("opening twice at once asks once", async () => {
	const tab = openTab();
	const fetch = answers(["a"]);
	await Promise.all([tab.open(ME, fetch), tab.open(ME, fetch)]);
	expect(fetch).toHaveBeenCalledOnce();
});

test("a reopened tab shows the stored copy without waiting", async () => {
	await tabWith(["a"]);
	secondsLater(3600);
	const reopened = openTab();
	await reopened.open(ME, neverAnswers());
	expect(reopened.value).toEqual(["a"]);
});

test("a copy under a minute old isn't fetched again", async () => {
	const tab = await tabWith(["old"]);
	const fetch = answers(["new"]);

	secondsLater(59);
	await tab.open(ME, fetch);
	await pause();
	expect(fetch).not.toHaveBeenCalled();

	secondsLater(2);
	await tab.open(ME, fetch);
	await expect.poll(() => tab.value).toEqual(["new"]);
	expect(fetch).toHaveBeenCalledOnce();
});

test("opening again while a refresh runs doesn't start another", async () => {
	const tab = await tabWith(["old"]);
	secondsLater(61);
	const { fetch, answer } = answeredByHand();
	await tab.open(ME, fetch);
	await tab.open(ME, fetch);
	expect(fetch).toHaveBeenCalledOnce();
	answer(0, ["new"]);
	await expect.poll(() => tab.value).toEqual(["new"]);
});

test("an unchanged answer keeps the same objects", async () => {
	const tab = await tabWith(["a"]);
	const before = tab.value;
	await tab.reload();
	expect(tab.value).toBe(before);
});

test("a late answer doesn't replace newer data", async () => {
	const tab = await tabWith(["first"]);
	secondsLater(61);
	const { fetch, answer } = answeredByHand();
	await tab.open(ME, fetch);
	// A save's reload starts after that refresh, and is answered before it.
	const reloading = tab.reload();
	answer(1, ["new"]);
	await reloading;
	answer(0, ["old"]);
	await pause();
	expect(tab.value).toEqual(["new"]);

	const reopened = openTab();
	await reopened.open(ME, neverAnswers());
	expect(reopened.value).toEqual(["new"]);
});

test("a first open overtaken by a reload waits for the reload's data", async () => {
	const tab = openTab();
	const { fetch, answer } = answeredByHand();
	const opening = tab.open(ME, fetch);
	await expect.poll(() => fetch.mock.calls.length).toBe(1);
	void tab.reload();
	answer(0, ["old"]);
	await pause();
	expect(tab.value).toBeUndefined();

	answer(1, ["new"]);
	await opening;
	expect(tab.value).toEqual(["new"]);
});

test("another person never sees the copy", async () => {
	const tab = await tabWith(["mine"]);
	for (const opened of [tab, openTab()]) {
		let ready = false;
		void opened.open(2, neverAnswers()).then(() => (ready = true));
		await pause();
		expect(opened.value).toBeUndefined();
		expect(ready).toBe(false);
	}
});

test("a copy from another version is ignored", async () => {
	await tabWith(["old shape"]);
	const storage = await caches.open("brskins:kept");
	const entry = await (await storage.match(URL))!.json();
	await storage.put(URL, new Response(JSON.stringify({ ...entry, version: "another" })));
	const reopened = openTab();
	void reopened.open(ME, neverAnswers());
	await pause();
	expect(reopened.value).toBeUndefined();
});

test("works without Cache Storage", async () => {
	vi.stubGlobal("caches", undefined);
	const tab = openTab();
	await tab.open(ME, answers(["a"]));
	await tab.open(ME, neverAnswers());
	expect(tab.value).toEqual(["a"]);
	await expect(clearKeptCopies()).resolves.toBeUndefined();
});

test("works when storing fails", async () => {
	vi.spyOn(Cache.prototype, "put").mockRejectedValue(new DOMException("full", "QuotaExceeded"));
	const tab = openTab();
	await tab.open(ME, answers(["a"]));
	await pause();
	expect(tab.value).toEqual(["a"]);
	expect(await storedEntries()).toHaveLength(0);
});

test("a failed reload keeps the data, and the next open tries again", async () => {
	const tab = await tabWith(["a"]);
	await tab.open(ME, answers({ message: "down" }, 500));
	expect(await tab.reload()).toBe(false);
	expect(tab.value).toEqual(["a"]);
	expect(await storedEntries()).toHaveLength(0);

	await tab.open(ME, answers(["new"]));
	await expect.poll(() => tab.value).toEqual(["new"]);
});

test.each([401, 403])("a %i removes the copy", async (status) => {
	const tab = await tabWith(["a"]);
	secondsLater(61);
	await tab.open(ME, answers({ message: "no" }, status));
	await stored().toBe(0);
	expect(tab.value).toBeUndefined();
});

test("clearing while a refresh runs leaves nothing stored", async () => {
	const tab = await tabWith(["a"]);
	secondsLater(61);
	const { fetch, answer } = answeredByHand();
	await tab.open(ME, fetch);
	await clearKeptCopies();
	answer(0, ["late"]);
	await pause();
	expect(tab.value).toBeUndefined();
	expect(await storedEntries()).toHaveLength(0);
});

test("a reload says when fresh data landed", async () => {
	const tab = await tabWith(["a"]);
	expect(await tab.reload()).toBe(true);
});

test("an expired copy is still shown, and refreshed even if it's new", async () => {
	const tab = await tabWith(["old"]);
	await expireCopy(URL);
	expect(await storedEntries()).toHaveLength(0);
	expect(tab.value).toEqual(["old"]);

	await tab.open(ME, answers(["new"]));
	await expect.poll(() => tab.value).toEqual(["new"]);
});

test("an answer asked for before the copy expired doesn't count as fresh", async () => {
	const tab = await tabWith(["first"]);
	secondsLater(61);
	const { fetch, answer } = answeredByHand();
	await tab.open(ME, fetch);
	await expireCopy(URL);
	answer(0, ["from before the write"]);
	await expect.poll(() => tab.value).toEqual(["from before the write"]);
	await pause();
	expect(await storedEntries()).toHaveLength(0);

	await tab.open(ME, answers(["new"]));
	await expect.poll(() => tab.value).toEqual(["new"]);
});
