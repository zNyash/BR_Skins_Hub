import { flushSync } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import "../../../../../routes/layout.css";
import AreaHandles from "./area-handles.svelte";

// 2 px per mm on a 152 × 95 mm tablet, the area in the middle.
const area = { x: 41, y: 27.5, w: 70, h: 40, cx: 76, cy: 47.5, rotation: 0 };
const on = { onstart: vi.fn(), onchange: vi.fn(), onend: vi.fn(), onnudge: vi.fn() };

beforeEach(() => Object.values(on).forEach((fn) => fn.mockReset()));

function mount(props: { ratio?: number | null; selected?: boolean } = {}) {
	const { container } = render(AreaHandles, {
		props: {
			area,
			tablet: { w: 152, h: 95 },
			scale: 2,
			ratio: null,
			name: "Active area",
			position: "",
			...on,
			...props
		}
	});
	return {
		root: container.querySelector<HTMLElement>("[data-area]")!,
		corner: (at: string) => container.querySelector<HTMLElement>(`[data-corner="${at}"]`)!
	};
}

function point(el: Element, type: string, x: number, y: number, init: PointerEventInit = {}) {
	el.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			pointerId: 1,
			pointerType: "mouse",
			clientX: x,
			clientY: y,
			...init
		})
	);
	flushSync();
}

// Made-up pointers can't be captured by the browser.
beforeEach(() => {
	vi.spyOn(Element.prototype, "setPointerCapture").mockImplementation(() => {});
});

const key = (type: string, name: string, target: EventTarget = window) =>
	target.dispatchEvent(new KeyboardEvent(type, { key: name, bubbles: true, cancelable: true }));

describe("AreaHandles", () => {
	it("doesn't take a click for a drag", () => {
		const { root } = mount();
		point(root, "pointerdown", 100, 100);
		point(root, "pointermove", 102, 100);
		point(root, "pointerup", 102, 100);
		expect(on.onstart).not.toHaveBeenCalled();
		expect(on.onchange).not.toHaveBeenCalled();
		expect(on.onend).not.toHaveBeenCalled();
	});

	it("moves the area by the drag's millimetres", () => {
		const { root } = mount();
		point(root, "pointerdown", 100, 100);
		point(root, "pointermove", 120, 90);
		point(root, "pointerup", 120, 90);
		expect(on.onstart).toHaveBeenCalledOnce();
		expect(on.onchange).toHaveBeenLastCalledWith({ w: 70, h: 40, cx: 86, cy: 42.5 });
		expect(on.onend).toHaveBeenCalledExactlyOnceWith(false);
	});

	it("resizes from a corner, and Shift keeps the proportions right away", () => {
		const { corner } = mount();
		const handle = corner("1,1");
		point(handle, "pointerdown", 100, 100);
		point(handle, "pointermove", 120, 100);
		expect(on.onchange).toHaveBeenLastCalledWith({ w: 80, h: 40, cx: 81, cy: 47.5 });
		key("keydown", "Shift");
		const kept = on.onchange.mock.lastCall![0];
		expect(kept.w / kept.h).toBeCloseTo(70 / 40, 2);
		key("keyup", "Shift");
		expect(on.onchange).toHaveBeenLastCalledWith({ w: 80, h: 40, cx: 81, cy: 47.5 });
	});

	it("cancels on Esc and ignores the rest of that press", () => {
		const { root } = mount();
		point(root, "pointerdown", 100, 100);
		point(root, "pointermove", 120, 100);
		key("keydown", "Escape");
		expect(on.onend).toHaveBeenCalledExactlyOnceWith(true);
		point(root, "pointermove", 140, 100);
		point(root, "pointerup", 140, 100);
		expect(on.onchange).toHaveBeenCalledOnce();
		expect(on.onend).toHaveBeenCalledOnce();
	});

	it("cancels when the browser takes the pointer", () => {
		const { root } = mount();
		point(root, "pointerdown", 100, 100);
		point(root, "pointermove", 120, 100);
		point(root, "pointercancel", 120, 100);
		expect(on.onend).toHaveBeenCalledExactlyOnceWith(true);
	});

	it("ignores a second finger", () => {
		const { root } = mount();
		point(root, "pointerdown", 100, 100);
		point(root, "pointerdown", 200, 200, { pointerId: 2 });
		point(root, "pointermove", 260, 200, { pointerId: 2 });
		expect(on.onchange).not.toHaveBeenCalled();
	});

	it("needs a tap before a finger can drag it, and lets go when tapped outside", () => {
		const { root } = mount();
		const touch = { pointerType: "touch" };
		const swipe = () => {
			point(root, "pointerdown", 100, 100, touch);
			point(root, "pointermove", 120, 100, touch);
			point(root, "pointerup", 120, 100, touch);
		};
		swipe();
		expect(on.onstart).not.toHaveBeenCalled();
		expect(getComputedStyle(root).touchAction).toBe("auto");

		root.click();
		flushSync();
		expect(getComputedStyle(root).touchAction).toBe("none");
		swipe();
		expect(on.onstart).toHaveBeenCalledOnce();

		point(document.body, "pointerdown", 1, 1, touch);
		expect(getComputedStyle(root).touchAction).toBe("auto");
	});

	it("is ready for a pen before it touches", () => {
		const { root } = mount();
		root.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "pen" }));
		flushSync();
		expect(getComputedStyle(root).touchAction).toBe("none");
	});

	it("nudges with the arrows, further with Shift", () => {
		const { root } = mount();
		key("keydown", "ArrowRight", root);
		expect(on.onnudge).toHaveBeenLastCalledWith({ w: 70, h: 40, cx: 76.1, cy: 47.5 });
		root.dispatchEvent(
			new KeyboardEvent("keydown", { key: "ArrowUp", shiftKey: true, bubbles: true })
		);
		expect(on.onnudge).toHaveBeenLastCalledWith({ w: 70, h: 40, cx: 76, cy: 46.5 });
	});
});
