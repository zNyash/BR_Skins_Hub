import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";

// The router isn't running in a component test: stand in for it with the History API.
vi.mock("$app/navigation", () => ({
	afterNavigate: () => {},
	replaceState: (url: URL | string) => window.history.replaceState({}, "", url)
}));
vi.mock("$app/state", () => ({
	page: {
		get url() {
			return new URL(window.location.href);
		},
		state: {}
	}
}));

import Harness from "./url-query-harness.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("useUrlQuery", () => {
	it("writes ?q= after a pause in typing and removes it when cleared", async () => {
		window.history.replaceState({}, "", "/");
		render(Harness);
		const input = page.getByRole("textbox");
		await userEvent.fill(input, "abc");
		expect(window.location.search).toBe("");
		await wait(450);
		expect(window.location.search).toBe("?q=abc");

		await userEvent.clear(input);
		await wait(450);
		expect(window.location.search).toBe("");
	});

	it("starts from ?q= and builds links with it", async () => {
		window.history.replaceState({}, "", "/?q=sort%3Anew");
		render(Harness);
		await expect.element(page.getByRole("textbox")).toHaveValue("sort:new");
		await expect.element(page.getByRole("link")).toHaveAttribute("href", "/x?q=sort%3Anew");
	});
});
