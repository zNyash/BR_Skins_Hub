import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import Harness from "./contract-harness.svelte";

// Every generic component with a root element merges `class`, forwards other props to that root,
// and exposes it as a bindable `ref`.
const OWN_CLASS: Record<string, string | null> = {
	card: "bg-layer-1",
	"curve-editor": "gap-3",
	"fade-text": "min-w-0",
	icon: "shrink-0",
	"list-row": "rounded-lg",
	popover: "fixed",
	"relative-time": null
};

describe("generic component contract", () => {
	for (const [name, own] of Object.entries(OWN_CLASS)) {
		it(`${name} merges class, forwards props and binds ref`, async () => {
			let ref: Element | null = null;
			render(Harness, { name, onref: (el) => (ref = el) });

			const root = document.querySelector('[data-testid="root"]');
			expect(root).not.toBeNull();
			expect(root!.classList).toContain("contract-x");
			if (own) expect(root!.classList).toContain(own);
			await expect.poll(() => ref).toBe(root);
		});
	}
});
