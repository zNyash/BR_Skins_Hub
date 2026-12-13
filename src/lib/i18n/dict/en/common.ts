import type { Entry } from "../../core";

export default {
	"common.save": { text: "Save", note: "Button that saves a form or dialog." },
	"common.cancel": { text: "Cancel", note: "Button that closes a dialog without saving." },
	"common.close": { text: "Close", note: "Button or label that closes a dialog or panel." },
	"common.confirm": { text: "Confirm", note: "Button that accepts a confirmation dialog." },
	"lang.switch_label": {
		text: "Language",
		note: "Accessible label of the language switch in the navbar."
	},
	"common.hue": {
		text: "Hue",
		note: "Screen-reader name of the 0-360 color hue slider and prefix of each color swatch, e.g. 'Hue 140'."
	},
	"common.hue_value": {
		text: "Hue value",
		note: "Screen-reader name of the number box next to the hue slider."
	},
	"common.bigger_photo": {
		text: "Bigger photo of {title}",
		note: "Screen-reader name of the small photo button on a card; {title} is the card's title."
	},
	"common.just_now": {
		text: "just now",
		note: "Shown in place of '3 minutes ago' when something changed less than a minute ago."
	},
	"common.items.one": { text: "{count} item", note: "Count of items, singular." },
	"common.items.other": { text: "{count} items", note: "Count of items, plural." }
} as const satisfies Record<string, Entry>;
