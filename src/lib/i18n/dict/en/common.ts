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
	"common.items.one": { text: "{count} item", note: "Count of items, singular." },
	"common.items.other": { text: "{count} items", note: "Count of items, plural." }
} as const satisfies Record<string, Entry>;
