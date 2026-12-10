import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import Harness from "./__tests__/grouped-harness.svelte";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));

// By item id: the floating copy drops `data-sortable-item`, so it never matches.
function center(id: string) {
	const el = document.querySelector<HTMLElement>(`[data-sortable-item="${id}"]`)!;
	const r = el.getBoundingClientRect();
	return { x: r.left + r.width / 2, y: r.top + r.height / 2, el };
}

function pointer(type: string, target: EventTarget, x: number, y: number, pointerType = "mouse") {
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			clientX: x,
			clientY: y,
			button: 0,
			pointerId: 1,
			pointerType,
			isPrimary: true
		})
	);
}

/** A mouse drag from an item's middle to (x, y), in a few steps, without releasing. */
async function dragTo(testId: string, x: number, y: number) {
	const from = center(testId);
	pointer("pointerdown", from.el, from.x, from.y);
	for (let i = 1; i <= 4; i++) {
		pointer(
			"pointermove",
			window,
			from.x + ((x - from.x) * i) / 4,
			from.y + ((y - from.y) * i) / 4
		);
		await frame();
	}
}

describe("sortable grouped mode", () => {
	it("drag from A to B between reports a between transfer", async () => {
		const onTransfer = vi.fn();
		render(Harness, { onTransfer });
		const b1 = center("b1");
		await dragTo("a2", b1.x, b1.y + 40); // below b1
		pointer("pointerup", window, b1.x, b1.y + 40);

		expect(onTransfer).toHaveBeenCalledWith({
			item: "a2",
			from: { list: "A", index: 1 },
			to: { kind: "between", list: "B", index: 1 }
		});
	});

	it("drop onto an item reports onto", async () => {
		const onTransfer = vi.fn();
		render(Harness, { onTransfer });
		const b1 = center("b1");
		await dragTo("a1", b1.x, b1.y);
		pointer("pointerup", window, b1.x, b1.y);

		expect(onTransfer).toHaveBeenCalledOnce();
		expect(onTransfer.mock.calls[0][0].to).toMatchObject({ kind: "onto", item: "b1" });
	});

	it("Escape returns the card and reports nothing", async () => {
		const onTransfer = vi.fn();
		const onOver = vi.fn();
		render(Harness, { onTransfer, onOver });
		const b1 = center("b1");
		await dragTo("a1", b1.x, b1.y + 40);
		window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
		pointer("pointerup", window, b1.x, b1.y + 40);

		expect(onTransfer).not.toHaveBeenCalled();
		expect(onOver).toHaveBeenLastCalledWith(null, "a1");
	});

	it("touch hold then release fires onPress, not a drag", async () => {
		const onPress = vi.fn();
		const onTransfer = vi.fn();
		render(Harness, { onPress, onTransfer });
		const a2 = center("a2");
		pointer("pointerdown", a2.el, a2.x, a2.y, "touch");
		await wait(300);
		pointer("pointerup", window, a2.x, a2.y, "touch");

		expect(onPress).toHaveBeenCalledWith("a2", a2.el);
		expect(onTransfer).not.toHaveBeenCalled();
	});

	it("touch swipe scrolls and never lifts", async () => {
		const onPress = vi.fn();
		render(Harness, { onPress });
		const a2 = center("a2");
		pointer("pointerdown", a2.el, a2.x, a2.y, "touch");
		pointer("pointermove", window, a2.x, a2.y - 20, "touch");
		await wait(300);

		expect(document.querySelector("[data-dragging]")).toBeNull();
		pointer("pointerup", window, a2.x, a2.y - 20, "touch");
		expect(onPress).not.toHaveBeenCalled();
	});

	it("grabbing a card again while its drop still settles keeps the new drag's ghost", async () => {
		render(Harness, {});
		const b1 = center("b1");
		await dragTo("a1", b1.x, b1.y + 40);
		pointer("pointerup", window, b1.x, b1.y + 40);
		// Straight away, before the first drop's settle timer runs.
		const a2 = center("a2");
		await dragTo("a1", a2.x, a2.y);
		await wait(300);

		const shell = [...document.body.children].find(
			(el) => el instanceof HTMLElement && el.style.position === "fixed"
		);
		expect(center("a1").el.hasAttribute("data-dragging")).toBe(true);
		expect(shell?.firstElementChild?.hasAttribute("data-dragging")).toBe(false);
		window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
		pointer("pointerup", window, a2.x, a2.y);
	});

	it("same-list reorder still uses onMove", async () => {
		const onMove = vi.fn();
		render(Harness, { grouped: false, onMove });
		const a2 = center("a2");
		await dragTo("a1", a2.x, a2.y + 10);
		pointer("pointerup", window, a2.x, a2.y + 10);

		expect(onMove).toHaveBeenCalledWith(0, 1);
	});
});
