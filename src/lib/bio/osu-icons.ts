import type { IconData } from "@brskins/ui/lucide-icon";

// Our own osu! icons (never ppy's art), drawn on Lucide's 24×24 grid in its stroke style so they sit
// next to Lucide icons. Mods, ranks and more modes' details land here as they're drawn.
const stroke = (paths: string) =>
	`<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">${paths}</g>`;

const icon = (paths: string): IconData => ({ body: stroke(paths), width: 24, height: 24 });

export const OSU_ICONS: Record<string, IconData> = {
	"mode-osu": icon('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/>'),
	"mode-taiko": icon(
		'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 7v10"/>'
	),
	"mode-catch": icon(
		'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="13.5" r="3.5"/><path d="M12 10V7.5c1 0 2-.5 2.5-1.5"/>'
	),
	"mode-mania": icon('<circle cx="12" cy="12" r="9"/><path d="M8.5 8v8M12 8v5M15.5 8v8"/>')
};
