import { prefersReducedMotion } from "@brskins/ui/motion";
import type { Action } from "svelte/action";
import { edgeDirection, findTarget, type DragTarget, type ListGeometry } from "./target";

/**
 * Usage: `use:sortable={{ onMove }}` on the container; each item gets `data-sortable-item` and
 * `class={SORTABLE_GHOST_CLASS}`, keyed by a stable id with `animate:flip`.
 *
 * The target is found against the slot positions measured when the drag starts, not the items' live
 * positions: the slots stay put during a drag, so animations can't make the target flip back and
 * forth. This assumes items of the same size, like grid cells.
 *
 * Grouped mode (`group` + `list`): lists sharing a group exchange items. Items carry their id as
 * `data-sortable-item="<id>"`. Inside the origin list a drag still reorders live through `onMove`;
 * anywhere else the action reports the target through `onOver` (render a placeholder marked
 * `data-sortable-placeholder` there) and commits with `onTransfer`. Vertical lists only.
 *
 * Controls never start a drag unless marked `[data-sortable-handle]`, and an item marked
 * `data-no-drag` can't be dragged at all. A drag starts after a few
 * pixels (mouse) or a short hold (touch), so clicks stay clicks and swiping still scrolls. A touch
 * hold released without moving calls `onPress` instead (e.g. to open a menu).
 */

export type Rect = { left: number; top: number; width: number; height: number };

export type Transfer = { item: string; from: { list: string; index: number }; to: DragTarget };

export type SortableOptions = {
	onMove: (from: number, to: number) => void;
	onDrop?: (from: number, to: number) => void;
	disabled?: boolean;
	/** Lists with the same group exchange items. */
	group?: string;
	/** This list's id in its group. */
	list?: string;
	canNest?: (dragged: string, target: string) => boolean;
	onOver?: (target: DragTarget | null, dragged: string) => void;
	onTransfer?: (move: Transfer) => void;
	/** A touch hold released without moving. */
	onPress?: (item: string, element: HTMLElement) => void;
	/** The pointer was held at the viewport's left or right edge (e.g. to show the next column). */
	onEdge?: (direction: -1 | 1) => void;
	/**
	 * A drag is starting, before the lists are measured: lists revealed here (call `flushSync`
	 * so the DOM is updated) take drops. Lists that change size later aren't re-measured.
	 */
	onStart?: (item: string) => void;
	/** The drag is over and the card has landed (or gone home). */
	onEnd?: () => void;
};

export const SORTABLE_GHOST_CLASS =
	"transition-[opacity,filter] duration-fast data-dragging:opacity-40 data-dragging:grayscale";

const ITEM_ATTR = "data-sortable-item";
const DRAGGING_ATTR = "data-dragging";
const OVER_ATTR = "data-sortable-over";
const PLACEHOLDER = "[data-sortable-placeholder]";
const NO_DRAG = "[data-no-drag]";
const IGNORE = `button, a, input, textarea, select, ${NO_DRAG}`;
const HANDLE = "[data-sortable-handle]";

const MOUSE_THRESHOLD_PX = 4;
const TOUCH_HOLD_MS = 200;
const TOUCH_SLOP_PX = 8;
// --- Motion ---
// Tracking has no transition: the copy is the pointer. Lift pivots around where it was grabbed;
// a touch lift scales a little more so the card shows past the finger.
const LIFT_MS = 150;
const LIFT_EASE = "cubic-bezier(0.165, 0.84, 0.44, 1)";
const LIFT_TRANSFORM = "rotate(-1.5deg) scale(1.03)";
const LIFT_TRANSFORM_TOUCH = "rotate(-1.5deg) scale(1.06)";
const LIFT_SHADOW = "0 12px 28px rgb(0 0 0 / 0.45)";
const NESTING_TRANSFORM = "rotate(0deg) scale(0.9)";
const NESTING_OPACITY = "0.8";
// The drag applied force, so the landing overshoots a hair before settling. Cancel has no force
// behind it: a quick, plain return.
const SETTLE_MS = 200;
const SETTLE_EASE = "cubic-bezier(0.34, 1.2, 0.64, 1)";
const CANCEL_MS = 150;
const CANCEL_EASE = LIFT_EASE;
// Reduced motion: tracking stays (the user makes that motion); everything else is a short fade.
const FADE_MS = 100;

/** The highlight on an item while a dragged card would drop onto it. */
export const SORTABLE_OVER_CLASS =
	"transition-[outline-color,scale] duration-fast data-sortable-over:outline-2 data-sortable-over:-outline-offset-2 data-sortable-over:outline-accent-color motion-safe:data-sortable-over:scale-[1.02]";
const SCROLL_EDGE_PX = 48;
const SCROLL_MAX_PX = 12;
const SWITCH_EDGE_PX = 24;
const SWITCH_HOLD_MS = 500;
/** Dropping onto an item is the second choice: the pointer has to rest on it this long first. */
const NEST_DELAY_MS = 300;

/** Mounted grouped lists, so a drag can measure every list it may land in. */
const groups = new Map<string, Map<HTMLElement, () => SortableOptions>>();

// Only the slots the shown items occupy are reordered, so a hidden item never moves.
export function moveVisible<T>(
	all: readonly T[],
	visible: readonly T[],
	from: number,
	to: number
): T[] {
	const inRange = (i: number) => i >= 0 && i < visible.length;
	if (!inRange(from) || !inRange(to)) return [...all];

	const slots = all.flatMap((item, i) => (visible.includes(item) ? [i] : []));
	const moved = moveItem(
		all.filter((item) => visible.includes(item)),
		from,
		to
	);
	const next = [...all];
	slots.forEach((slot, i) => (next[slot] = moved[i]));
	return next;
}

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
	const copy = [...list];
	const inRange = (i: number) => i >= 0 && i < list.length;
	if (!inRange(from) || !inRange(to)) return copy;

	const [item] = copy.splice(from, 1);
	copy.splice(to, 0, item);
	return copy;
}

export function slotAtPoint(slots: readonly Rect[], x: number, y: number): number {
	return slots.findIndex(
		(s) => x >= s.left && x < s.left + s.width && y >= s.top && y < s.top + s.height
	);
}

const pageRect = (el: Element): Rect => {
	const r = el.getBoundingClientRect();
	return { left: r.left + scrollX, top: r.top + scrollY, width: r.width, height: r.height };
};

const itemsOf = (list: HTMLElement) =>
	[...list.children].filter(
		(el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute(ITEM_ATTR)
	);

const sameTarget = (a: DragTarget | null, b: DragTarget | null) =>
	a === b ||
	(!!a &&
		!!b &&
		a.kind === b.kind &&
		a.list === b.list &&
		a.index === b.index &&
		(a.kind !== "onto" || b.kind !== "onto" || a.item === b.item));

function scrollParent(el: HTMLElement | null): HTMLElement | null {
	for (let node = el; node && node !== document.body; node = node.parentElement) {
		const { overflowY } = getComputedStyle(node);
		if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) {
			return node;
		}
	}
	return null;
}

/** Elements between `el` and the page that clip or scroll their content, `el` included. */
function clippers(el: HTMLElement): HTMLElement[] {
	const out: HTMLElement[] = [];
	for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
		const { overflowX, overflowY } = getComputedStyle(n);
		if (overflowX !== "visible" || overflowY !== "visible") out.push(n);
	}
	return out;
}

const scrollOf = (els: readonly HTMLElement[]) =>
	els.reduce((sum, n) => ({ x: sum.x + n.scrollLeft, y: sum.y + n.scrollTop }), { x: 0, y: 0 });

const shift = (r: Rect, dx: number, dy: number): Rect => ({
	...r,
	left: r.left - dx,
	top: r.top - dy
});

function intersect(rects: readonly Rect[]): Rect | undefined {
	if (!rects.length) return undefined;
	const left = Math.max(...rects.map((r) => r.left));
	const top = Math.max(...rects.map((r) => r.top));
	const right = Math.min(...rects.map((r) => r.left + r.width));
	const bottom = Math.min(...rects.map((r) => r.top + r.height));
	return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

/**
 * A list as measured at drag start, plus what's needed to follow its scrolling afterwards
 * without measuring again: re-measuring mid-drag would read rows mid-`animate:flip` and make the
 * target flicker. `outer` scrolls the list itself; `inner` (outer + the list) scrolls its rows.
 */
type Measured = ListGeometry & {
	outer: HTMLElement[];
	inner: HTMLElement[];
	outer0: { x: number; y: number };
	inner0: { x: number; y: number };
};

export const sortable: Action<HTMLElement, SortableOptions> = (node, initialOptions) => {
	let options = initialOptions;
	const getOptions = () => options;

	// --- State of the current press/drag (reset by `reset`) ---
	let pressed: HTMLElement | null = null;
	let pointerId = -1;
	let pointerType = "";
	let startX = 0;
	let startY = 0;
	let lastX = 0;
	let lastY = 0;
	let holdTimer: ReturnType<typeof setTimeout> | undefined;
	let dragging = false;
	/** Moved past the slop since the drag started; a touch drag that never did is a press. */
	let moved = false;

	/** The shell that tracks the pointer; `card` inside it carries the lift. */
	let copy: HTMLElement | null = null;
	let card: HTMLElement | null = null;
	let reduced = false;
	let offsetX = 0;
	let offsetY = 0;
	/** Slot positions in page coordinates, so scrolling during a drag doesn't shift them. */
	let slots: Rect[] = [];
	let origin = -1;
	let current = -1;

	// Grouped mode
	let draggedId = "";
	let measured: Measured[] = [];
	let lists = new Map<string, HTMLElement>();
	let target: DragTarget | null = null;
	let overEl: HTMLElement | null = null;
	let frameId = 0;
	let edgeSince = 0;
	/** The item the pointer is resting on, and since when, for the nest delay. */
	let restingOn = "";
	let restingSince = 0;
	let restTimer: ReturnType<typeof setTimeout> | undefined;
	let edgeDir: -1 | 0 | 1 = 0;

	const grouped = () => !!options.group && !!options.list;

	function register(opts: SortableOptions) {
		for (const members of groups.values()) members.delete(node);
		if (!opts.group || !opts.list) return;
		if (!groups.has(opts.group)) groups.set(opts.group, new Map());
		groups.get(opts.group)!.set(node, getOptions);
	}
	register(options);

	// --- Press ---
	function onPointerDown(event: PointerEvent) {
		if (options.disabled || pressed || event.button !== 0) return;

		const pressedOn = event.target as Element;
		const ignored = pressedOn.closest(IGNORE);
		if (ignored && !ignored.matches(HANDLE)) return;
		const item = pressedOn.closest<HTMLElement>(`[${ITEM_ATTR}]`);
		if (!item || item.parentElement !== node || item.matches(NO_DRAG)) return;

		pressed = item;
		pointerId = event.pointerId;
		pointerType = event.pointerType;
		startX = lastX = event.clientX;
		startY = lastY = event.clientY;

		if (event.pointerType === "touch") {
			holdTimer = setTimeout(() => startDrag(lastX, lastY), TOUCH_HOLD_MS);
		}

		window.addEventListener("pointermove", onPointerMove);
		window.addEventListener("pointerup", onPointerUp);
		window.addEventListener("pointercancel", onPointerCancel);
		window.addEventListener("keydown", onKeyDown, true);
		// Browsers only let a listener stop touch scrolling when it's registered with passive: false.
		window.addEventListener("touchmove", onTouchMove, { passive: false });
	}

	function onPointerMove(event: PointerEvent) {
		if (event.pointerId !== pointerId) return;
		lastX = event.clientX;
		lastY = event.clientY;
		const distance = Math.hypot(lastX - startX, lastY - startY);

		if (!dragging) {
			if (event.pointerType === "touch") {
				// Moving before the hold finished means the user is scrolling, not dragging.
				if (distance > TOUCH_SLOP_PX) reset();
				return;
			}
			if (distance < MOUSE_THRESHOLD_PX) return;
			startDrag(startX, startY);
		}
		if (distance > TOUCH_SLOP_PX) moved = true;
		followPointer(lastX, lastY);
	}

	function onPointerUp(event: PointerEvent) {
		if (event.pointerId !== pointerId) return;
		if (!dragging) return reset();

		swallowNextClick();
		if (pointerType === "touch" && !moved && options.onPress) {
			const item = pressed!;
			const id = item.getAttribute(ITEM_ATTR) ?? "";
			cancel();
			options.onPress(id, item);
			return;
		}
		const [from, to] = [origin, current];
		const transfer = grouped() && target && !inOrigin(target) ? target : null;
		const list = options.list ?? "";
		const id = draggedId;
		const onTransfer = options.onTransfer;
		// A transfer commits once the copy has landed: committing now would show the real card
		// in its new list under the still-gliding copy.
		drop(transfer, false, () => {
			if (transfer) onTransfer?.({ item: id, from: { list, index: from }, to: transfer });
		});
		if (!transfer && from !== to) options.onDrop?.(from, to);
	}

	function onPointerCancel(event: PointerEvent) {
		if (event.pointerId === pointerId) cancel();
	}

	function onKeyDown(event: KeyboardEvent) {
		if (event.key !== "Escape" || !dragging) return;
		// Caught on window before anything else, so this Escape doesn't also close the editor or a dialog.
		event.preventDefault();
		event.stopPropagation();
		cancel();
	}

	function onScroll() {
		if (dragging) followPointer(lastX, lastY);
	}

	function onTouchMove(event: TouchEvent) {
		if (dragging) event.preventDefault();
	}

	// --- Drag ---
	function measure() {
		slots = itemsOf(node).map(pageRect);
		if (!grouped()) return;
		lists = new Map();
		measured = [];
		for (const [el, opts] of groups.get(options.group!) ?? []) {
			// A list inside the dragged card would let it land inside itself.
			if (pressed?.contains(el)) continue;
			const id = opts().list!;
			lists.set(id, el);
			const inner = clippers(el);
			const outer = inner[0] === el ? inner.slice(1) : inner;
			measured.push({
				id,
				rect: pageRect(el),
				clip: intersect(inner.map(pageRect)),
				items: itemsOf(el).map((item) => ({
					id: item.getAttribute(ITEM_ATTR) ?? "",
					rect: pageRect(item)
				})),
				outer,
				inner,
				outer0: scrollOf(outer),
				inner0: scrollOf(inner)
			});
		}
	}

	/** The start-of-drag geometry, moved by however far each list or its column has scrolled since. */
	function geometry(): ListGeometry[] {
		return measured.map((m) => {
			const o = scrollOf(m.outer);
			const i = scrollOf(m.inner);
			const [ox, oy] = [o.x - m.outer0.x, o.y - m.outer0.y];
			const [ix, iy] = [i.x - m.inner0.x, i.y - m.inner0.y];
			return {
				id: m.id,
				rect: shift(m.rect, ox, oy),
				clip: m.clip && shift(m.clip, ox, oy),
				items: m.items.map((item) => ({ id: item.id, rect: shift(item.rect, ix, iy) }))
			};
		});
	}

	function startDrag(x: number, y: number) {
		if (!pressed || dragging) return;
		clearTimeout(holdTimer);

		const list = itemsOf(node);
		origin = current = list.indexOf(pressed);
		if (origin === -1) return reset();
		draggedId = pressed.getAttribute(ITEM_ATTR) ?? "";
		options.onStart?.(draggedId);
		measure();

		const rect = pressed.getBoundingClientRect();
		offsetX = x - rect.left;
		offsetY = y - rect.top;

		reduced = prefersReducedMotion();
		// The shell moves with a transform written each pointermove and never transitions while
		// tracking. The card inside is cloned before the item is marked, so it keeps full color.
		copy = document.createElement("div");
		Object.assign(copy.style, {
			position: "fixed",
			left: "0",
			top: "0",
			width: `${rect.width}px`,
			height: `${rect.height}px`,
			zIndex: "9999",
			pointerEvents: "none",
			transform: `translate3d(${rect.left}px, ${rect.top}px, 0)`
		});
		card = pressed.cloneNode(true) as HTMLElement;
		card.removeAttribute(ITEM_ATTR);
		// A card grabbed again while its last drop still settles is still marked.
		card.removeAttribute(DRAGGING_ATTR);
		Object.assign(card.style, {
			width: "100%",
			height: "100%",
			margin: "0",
			cursor: "grabbing",
			transformOrigin: `${offsetX}px ${offsetY}px`,
			transition: ["transform", "box-shadow", "opacity"]
				.map((p) => `${p} ${LIFT_MS}ms ${LIFT_EASE}`)
				.join(", ")
		});
		copy.appendChild(card);
		document.body.appendChild(copy);
		// Next frame, so the transition animates it "popping out".
		const lifted = card;
		const touch = pointerType === "touch";
		requestAnimationFrame(() => {
			if (!reduced) lifted.style.transform = touch ? LIFT_TRANSFORM_TOUCH : LIFT_TRANSFORM;
			lifted.style.boxShadow = LIFT_SHADOW;
		});

		pressed.setAttribute(DRAGGING_ATTR, "");
		document.body.style.userSelect = "none";
		document.body.style.cursor = "grabbing";
		dragging = true;
		moved = false;
		if (grouped()) {
			frameId = requestAnimationFrame(tick);
			// Any column scrolling (wheel, auto-scroll, a column switch) moves rows under a still finger.
			window.addEventListener("scroll", onScroll, true);
		}
	}

	const inOrigin = (t: DragTarget) => t.kind === "between" && t.list === options.list;

	function followPointer(x: number, y: number) {
		if (!copy) return;
		copy.style.transform = `translate3d(${x - offsetX}px, ${y - offsetY}px, 0)`;

		if (!grouped()) {
			const slot = slotAtPoint(slots, x + scrollX, y + scrollY);
			if (slot !== -1 && slot !== current) moveTo(slot);
			return;
		}

		const boxes = geometry();
		let next = findTarget(boxes, x + scrollX, y + scrollY, draggedId, options.canNest);
		// Moving past items is the main thing a drag does: only a pause on one nests into it.
		if (next?.kind === "onto") {
			if (next.item !== restingOn) {
				restingOn = next.item;
				restingSince = performance.now();
				// Re-checks once the delay has passed, even if the pointer doesn't move again.
				clearTimeout(restTimer);
				restTimer = setTimeout(() => dragging && followPointer(lastX, lastY), NEST_DELAY_MS + 16);
			}
			if (performance.now() - restingSince < NEST_DELAY_MS) {
				next = findTarget(boxes, x + scrollX, y + scrollY, draggedId);
			}
		} else {
			restingOn = "";
			clearTimeout(restTimer);
		}
		if (next && inOrigin(next)) {
			// Home list: reorder live, the same as without a group.
			if (next.index !== current) moveTo(next.index);
		} else if (current !== origin) {
			moveTo(origin);
		}
		if (!sameTarget(next, target)) {
			target = next;
			setOver(target?.kind === "onto" ? target : null);
			options.onOver?.(target && !inOrigin(target) ? target : null, draggedId);
		}
	}

	function moveTo(index: number) {
		options.onMove(current, index);
		current = index;
	}

	function setOver(onto: Extract<DragTarget, { kind: "onto" }> | null) {
		overEl?.removeAttribute(OVER_ATTR);
		overEl = onto
			? (itemsOf(lists.get(onto.list)!).find((el) => el.getAttribute(ITEM_ATTR) === onto.item) ??
				null)
			: null;
		overEl?.setAttribute(OVER_ATTR, "");
		// Over a nest target the copy shrinks and lets the target show through: "it goes inside".
		if (card && dragging) {
			const lift = pointerType === "touch" ? LIFT_TRANSFORM_TOUCH : LIFT_TRANSFORM;
			card.style.opacity = overEl ? NESTING_OPACITY : "";
			if (!reduced) card.style.transform = overEl ? NESTING_TRANSFORM : lift;
		}
	}

	/** Per frame while a grouped drag runs: scrolls a column near its edge, switches columns at the screen edge. */
	function tick(now: number) {
		if (!dragging) return;
		const listEl = target ? lists.get(target.list) : node;
		const scroller = scrollParent(listEl ?? node);
		if (scroller) {
			const r = scroller.getBoundingClientRect();
			const up = lastY - r.top;
			const down = r.bottom - lastY;
			const speed = (gap: number) => SCROLL_MAX_PX * Math.min(1, 1 - gap / SCROLL_EDGE_PX);
			const step = up < SCROLL_EDGE_PX ? -speed(up) : down < SCROLL_EDGE_PX ? speed(down) : 0;
			const inside = lastX >= r.left && lastX < r.right;
			if (step && inside && lastY > r.top - SCROLL_EDGE_PX && lastY < r.bottom + SCROLL_EDGE_PX) {
				const before = scroller.scrollTop;
				scroller.scrollTop += Math.round(step);
				// A card carried through a column is a drag, not a press.
				if (scroller.scrollTop !== before) moved = true;
			}
		}

		const dir = options.onEdge ? edgeDirection(lastX, innerWidth, SWITCH_EDGE_PX) : 0;
		if (dir !== edgeDir) {
			edgeDir = dir;
			edgeSince = now;
		} else if (dir && now - edgeSince > SWITCH_HOLD_MS) {
			edgeSince = now;
			moved = true;
			options.onEdge?.(dir);
		}
		frameId = requestAnimationFrame(tick);
	}

	/**
	 * Glides the copy into its landing place, then removes it. Onto another item it shrinks into
	 * that item's middle; with reduced motion, or nowhere to land, it fades where it is.
	 */
	function drop(transfer: DragTarget | null, cancelled = false, landed?: () => void) {
		const shell = copy;
		const inner = card;
		const item = pressed;
		let land: Rect | undefined = slots[current];
		if (transfer) {
			const listEl = lists.get(transfer.list);
			const spot =
				transfer.kind === "onto"
					? overEl
					: (listEl?.querySelector<HTMLElement>(PLACEHOLDER) ?? null);
			land = spot ? pageRect(spot) : undefined;
		}

		const ms = reduced || !land ? FADE_MS : cancelled ? CANCEL_MS : SETTLE_MS;
		if (shell && inner) {
			if (reduced || !land) {
				shell.style.transition = `opacity ${ms}ms ease-out`;
				shell.style.opacity = "0";
			} else {
				const ease = cancelled ? CANCEL_EASE : SETTLE_EASE;
				const onto = transfer?.kind === "onto";
				const x = land.left - scrollX + (onto ? land.width / 2 - shell.offsetWidth / 2 : 0);
				const y = land.top - scrollY + (onto ? land.height / 2 - shell.offsetHeight / 2 : 0);
				shell.style.transition = `transform ${ms}ms ${ease}, opacity ${ms}ms ease-out`;
				shell.style.transform = `translate3d(${x}px, ${y}px, 0)`;
				inner.style.transition = `transform ${ms}ms ${ease}, box-shadow ${ms}ms ease-out`;
				inner.style.transform = onto ? "scale(0.6)" : "none";
				inner.style.boxShadow = "none";
				if (onto) shell.style.opacity = "0";
			}
		}
		const onOver = grouped() ? options.onOver : undefined;
		const onEnd = options.onEnd;
		const id = draggedId;
		setTimeout(() => {
			shell?.remove();
			// Unless it was grabbed again meanwhile: that drag owns the mark now.
			if (item !== pressed) item?.removeAttribute(DRAGGING_ATTR);
			// The placeholder holds the landing spot until the real card takes it.
			if (transfer) {
				landed?.();
				onOver?.(null, id);
			}
			onEnd?.();
		}, ms);

		if (!transfer) onOver?.(null, id);
		copy = card = null; // `reset` must not remove it before the glide ends
		reset();
	}

	function cancel() {
		if (!dragging) return reset();
		if (current !== origin) moveTo(origin);
		drop(null, true);
	}

	/** The click that follows a drag's pointerup would otherwise land on whatever is under the pointer. */
	function swallowNextClick() {
		const swallow = (e: MouseEvent) => {
			e.stopPropagation();
			e.preventDefault();
		};
		window.addEventListener("click", swallow, { capture: true, once: true });
		setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
	}

	function reset() {
		clearTimeout(holdTimer);
		cancelAnimationFrame(frameId);
		copy?.remove();
		if (pressed && !dragging) pressed.removeAttribute(DRAGGING_ATTR);
		setOver(null);
		pressed = null;
		copy = card = null;
		pointerId = -1;
		dragging = false;
		moved = false;
		slots = [];
		measured = [];
		target = null;
		restingOn = "";
		clearTimeout(restTimer);
		edgeDir = 0;
		document.body.style.userSelect = "";
		document.body.style.cursor = "";

		window.removeEventListener("pointermove", onPointerMove);
		window.removeEventListener("pointerup", onPointerUp);
		window.removeEventListener("pointercancel", onPointerCancel);
		window.removeEventListener("keydown", onKeyDown, true);
		window.removeEventListener("touchmove", onTouchMove);
		window.removeEventListener("scroll", onScroll, true);
	}

	// A long press on touch would open the context menu (e.g. "save image") instead of dragging.
	function onContextMenu(event: Event) {
		if (pressed) event.preventDefault();
	}

	node.addEventListener("pointerdown", onPointerDown);
	node.addEventListener("contextmenu", onContextMenu);

	return {
		update(newOptions) {
			options = newOptions;
			register(options);
		},
		destroy() {
			if (pressed) pressed.removeAttribute(DRAGGING_ATTR);
			reset();
			for (const members of groups.values()) members.delete(node);
			node.removeEventListener("pointerdown", onPointerDown);
			node.removeEventListener("contextmenu", onContextMenu);
		}
	};
};
