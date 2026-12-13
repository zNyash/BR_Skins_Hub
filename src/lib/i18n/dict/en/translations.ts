import type { Entry } from "../../core";

// The dashboard's Translations page, where Translators and the Owner fix lines.
export default {
	"translations.title": {
		text: "Translations",
		note: "Heading of the dashboard's Translations page."
	},
	"translations.intro": {
		text: "Fix any line of the site. A fix goes live on the next page load, no deploy needed.",
		note: "Short explanation under the Translations page heading."
	},
	"translations.search": {
		text: "Search keys, English, Portuguese or notes",
		note: "Placeholder of the Translations page's search box."
	},
	"translations.filter_label": {
		text: "Filter lines",
		note: "Screen-reader name of the Translations page's filter tabs."
	},
	"translations.filter.untranslated": {
		text: "Not translated",
		note: "Translations page filter: lines with no Portuguese yet."
	},
	"translations.filter.fixed": {
		text: "Fixed",
		note: "Translations page filter: lines someone fixed on this page."
	},
	"translations.filter.out_of_date": {
		text: "Out of date",
		note: "Translations page filter: fixed lines whose original text changed since the fix."
	},
	"translations.filter.unused": {
		text: "Unused",
		note: "Translations page filter: fixes for lines the site no longer has."
	},
	"translations.edit_english": {
		text: "Edit English",
		note: "Switch on the Translations page that makes the English column editable too, for typos."
	},
	"translations.english": {
		text: "English",
		note: "Label of the English column on the Translations page."
	},
	"translations.portuguese": {
		text: "Portuguese",
		note: "Label of the Portuguese column on the Translations page."
	},
	"translations.out_of_date_hint": {
		text: "The original changed since this fix. Check it still fits, then save it again.",
		note: "Shown on a Translations page line marked out of date."
	},
	"translations.fixed_by": {
		text: "Fixed by {name}",
		note: 'On a fixed line of the Translations page, followed by when (e.g. "3 days ago"). {name} is an osu! username.'
	},
	"translations.osu_id": {
		text: "osu! {id}",
		note: "Stands in for a username we don't know, with the osu! account number."
	},
	"translations.original": {
		text: "Original: {text}",
		note: "Under a fixed line on the Translations page: the site's text before the fix."
	},
	"translations.missing": {
		text: "Not translated yet",
		note: "Placeholder of an empty Portuguese box on the Translations page."
	},
	"translations.still_fits": {
		text: "Still fits",
		note: "Button on an out-of-date line of the Translations page: keeps the fix as it is and marks it checked against the new original."
	},
	"translations.undo": {
		text: "Undo",
		note: "Button on the Translations page that throws away unsaved typing in a line."
	},
	"translations.reset": {
		text: "Reset to original",
		note: "Button on the Translations page that removes a fix, so the original text shows again."
	},
	"translations.reset_title": {
		text: "Reset this line to the original?",
		note: "Confirmation dialog title before removing a fix on the Translations page."
	},
	"translations.reset_text": {
		text: "The fix and its history are deleted, and the site shows the original text again.",
		note: "Confirmation dialog text before removing a fix on the Translations page."
	},
	"translations.history": {
		text: "History",
		note: "Button on the Translations page that opens a line's earlier versions."
	},
	"translations.restore": {
		text: "Restore",
		note: "Button next to an earlier version of a line, which puts it back on the site."
	},
	"translations.saved": {
		text: "Saved, it's live",
		note: "Success toast after saving a fix on the Translations page."
	},
	"translations.reset_done": {
		text: "Back to the original",
		note: "Success toast after resetting a line on the Translations page."
	},
	"translations.restored": {
		text: "Restored that version",
		note: "Success toast after restoring an earlier version of a line."
	},
	"translations.deleted": {
		text: "Deleted",
		note: "Success toast after deleting an unused fix on the Translations page."
	},
	"translations.delete": {
		text: "Delete",
		note: "Button that deletes an unused fix on the Translations page."
	},
	"translations.unused_intro": {
		text: "These fixes are for lines the site no longer has. They do nothing, so you can delete them.",
		note: "Explanation above the list of unused fixes on the Translations page."
	},
	"translations.empty": {
		text: "No lines here",
		note: "Shown on the Translations page when the search or filter matches nothing."
	}
} as const satisfies Record<string, Entry>;
