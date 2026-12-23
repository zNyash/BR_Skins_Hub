export type Box = { top: number; left: number; width: number; height: number };
type Size = { width: number; height: number };

export const POPOVER_GAP = 8;
export const VIEWPORT_MARGIN = 8;

/** Which part of the trigger the popover lines up with: its left edge, or its middle. */
export type PopoverAlign = "start" | "center";

export function placePopover(
	trigger: Box,
	popover: Size,
	viewport: Size,
	align: PopoverAlign = "start"
): { top: number; left: number } {
	let top = trigger.top + trigger.height + POPOVER_GAP;
	const above = trigger.top - POPOVER_GAP - popover.height;
	if (top + popover.height > viewport.height - VIEWPORT_MARGIN && above >= VIEWPORT_MARGIN)
		top = above;

	const maxLeft = viewport.width - popover.width - VIEWPORT_MARGIN;
	const start =
		align === "center" ? trigger.left + (trigger.width - popover.width) / 2 : trigger.left;
	const left = Math.max(VIEWPORT_MARGIN, Math.min(start, maxLeft));
	return { top, left };
}
