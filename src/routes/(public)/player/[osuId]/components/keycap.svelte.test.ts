import { expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Keycap from "./keycap.svelte";

it("keeps mouse buttons short, with the full name for screen readers", async () => {
	render(Keycap, { key: { kind: "mouse", label: "Mouse 1" } });
	await expect.element(page.getByText("M1")).toBeInTheDocument();
	await expect.element(page.getByText("Mouse 1")).toBeInTheDocument();
});
