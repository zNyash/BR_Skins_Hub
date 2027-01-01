import { expect, test, vi } from "vitest";
import { keepList } from "./kept-list.svelte";

const reply =
	(body: unknown, status = 200) =>
	async () =>
		new Response(JSON.stringify(body), { status });

test("the first visit waits for the list", async () => {
	const list = keepList<string>("/list");
	expect(await list.load(reply(["a"]))).toEqual(["a"]);
});

test("coming back shows the kept list at once, then the new one when it arrives", async () => {
	const list = keepList<string>("/list");
	await list.load(reply(["old"]));

	let answer!: (response: Response) => void;
	const loaded = await list.load(() => new Promise((resolve) => (answer = resolve)));
	expect(list.latest(loaded)).toEqual(["old"]);

	answer(new Response('["new"]'));
	await expect.poll(() => list.latest(loaded)).toEqual(["new"]);
});

test("an unchanged list isn't swapped, so nothing is drawn again", async () => {
	const list = keepList<string>("/list");
	const first = await list.load(reply(["a"]));
	const fetchAgain = vi.fn(reply(["a"]));
	await list.load(fetchAgain);
	await new Promise((resolve) => setTimeout(resolve, 20));
	expect(fetchAgain).toHaveBeenCalledOnce();
	expect(list.latest([])).toBe(first);
});

test("a failed refresh keeps the list", async () => {
	const list = keepList<string>("/list");
	await list.load(reply(["a"]));
	await list.load(reply({ message: "down" }, 500));
	await new Promise((resolve) => setTimeout(resolve, 20));
	expect(list.latest([])).toEqual(["a"]);
});

test("a failed first visit shows the error", async () => {
	const list = keepList<string>("/list");
	await expect(list.load(reply({ message: "down" }, 500))).rejects.toMatchObject({
		status: 500,
		body: { message: "down" }
	});
});
