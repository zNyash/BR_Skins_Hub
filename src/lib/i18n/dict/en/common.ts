import type { Entry } from "../../core";

export default {
	"common.save": { text: "Save", note: "Button that saves a form or dialog." },
	"common.cancel": { text: "Cancel", note: "Button that closes a dialog without saving." },
	"common.close": { text: "Close", note: "Button or label that closes a dialog or panel." },
	"common.confirm": { text: "Confirm", note: "Button that accepts a confirmation dialog." },
	"lang.item": {
		text: "Language: {name}",
		note: "Profile menu row that switches the site language; {name} is the current language's own name (English, Português)."
	},
	"lang.switch_to": {
		text: "Switch to {name}",
		note: "Accessible label and tooltip of the language switch; {name} is the other language's own name (English, Português)."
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
	"common.items.other": { text: "{count} items", note: "Count of items, plural." },
	"inbox.label": {
		text: "Messages",
		note: "Accessible name of the bell button in the navbar and the dashboard rail that opens the player's messages."
	},
	"inbox.unread": {
		text: "Messages, {count} unread",
		note: "Accessible name of the bell button when some messages are unread; {count} is how many."
	},
	"inbox.empty": {
		text: "No messages yet",
		note: "Shown in the messages panel when the player has no messages."
	},
	"inbox.approved": {
		text: "Approved: {skin}",
		note: "Message title when a moderator approved the player's skin request; {skin} is the skin's name. Links to the skin's page."
	},
	"inbox.declined": {
		text: "Declined: {skin}",
		note: "Message title when a moderator declined the player's skin request; {skin} is the skin's name. The reason, if any, shows under it."
	},
	"inbox.profile_created": {
		text: "Welcome! Your page is ready. Turn on edit mode to add your skins and setup.",
		note: "Message the player gets when their page was made on their first login. Links to their page."
	},
	"inbox.signup_cap": {
		text: "The hourly limit of new pages was hit. Some players logged in without getting one.",
		note: "Owner-only message when the hourly cap on automatic pages turned someone away. Links to the dashboard."
	},
	"inbox.report_resolved": {
		text: "Your report about {name} was resolved",
		note: "Message title when staff resolved the player's report; {name} is the reported player, skin or device. Staff's note, if any, shows under it."
	},
	"inbox.report_dismissed": {
		text: "Your report about {name} was dismissed",
		note: "Message title when staff dismissed the player's report; {name} is the reported player, skin or device. Staff's note, if any, shows under it."
	},
	"inbox.report_resolved_generic": {
		text: "Your report was resolved",
		note: "Same as the resolved message, when the reported thing was deleted before staff handled it."
	},
	"inbox.report_dismissed_generic": {
		text: "Your report was dismissed",
		note: "Same as the dismissed message, when the reported thing was deleted before staff handled it."
	},
	"inbox.delete": {
		text: "Delete message",
		note: "Accessible name of the small delete button on each message in the messages panel."
	}
} as const satisfies Record<string, Entry>;
