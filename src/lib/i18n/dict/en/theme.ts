import type { Entry } from "../../core";

// The color theme editor and its import/export. Used by the dashboard and by player pages.
export default {
	"theme.draft_saved": {
		text: "Draft saved in this browser",
		note: "Under the Theme page title: edits are kept in this browser only."
	},
	"theme.reset": {
		text: "Reset to default",
		note: "Theme page button: replace the draft with the site's current theme."
	},
	"theme.reset_title": {
		text: "Reset to default?",
		note: "Confirmation before resetting the theme draft."
	},
	"theme.reset_text": {
		text: "The draft is replaced by the site's current theme.",
		note: "Under 'Reset to default?'."
	},
	"theme.reset_confirm": {
		text: "Reset",
		note: "Confirm button of the reset confirmation."
	},
	"theme.import_json": {
		text: "Import JSON",
		note: "Theme page button and dialog title: paste a theme saved as JSON."
	},
	"theme.import_text": {
		text: "Paste a theme exported with Copy JSON. It replaces the draft.",
		note: "Under the Import JSON dialog's title."
	},
	"theme.import_field": {
		text: "Theme JSON",
		note: "Screen-reader name of the Import JSON text box."
	},
	"theme.import": { text: "Import", note: "Submit button of the Import JSON dialog." },
	"theme.imported": { text: "Theme imported", note: "Toast after importing a theme." },
	"theme.not_json": {
		text: "Not valid JSON",
		note: "Import JSON error when the pasted text isn't JSON."
	},
	"theme.too_large": {
		text: "Theme is too large",
		note: "Theme import error when the JSON is over 32 KB."
	},
	"theme.invalid_color": {
		text: "Invalid color",
		note: "Import JSON error for a color that can't be read, after the field's path."
	},
	"theme.copy_json": {
		text: "Copy JSON",
		note: "Theme page button: copy the draft as JSON."
	},
	"theme.copy_css": {
		text: "Copy CSS",
		note: "Theme page button: copy the draft as CSS for the site's tokens file."
	},
	"theme.json_copied": { text: "JSON copied", note: "Toast after Copy JSON." },
	"theme.css_copied": { text: "CSS copied", note: "Toast after Copy CSS." },
	"theme.more": {
		text: "More: import, copy JSON, reset",
		note: "Screen-reader name of the ⋯ menu on phones."
	},
	"theme.preview_failed": {
		text: "Preview can't render: {error}",
		note: "Shown in place of the preview when a color breaks it; {error} is technical."
	},
	"theme.group.layers": {
		text: "Layers",
		note: "Theme group: the background steps from crust to layer-5."
	},
	"theme.group.text": { text: "Text", note: "Theme group: text colors." },
	"theme.group.accent": { text: "Accent", note: "Theme group: the accent color." },
	"theme.group.status": {
		text: "Status",
		note: "Theme group: success, warning, error colors."
	},
	"theme.group.aliases": {
		text: "Aliases",
		note: "Theme group: names that point at another color (card → layer-1)."
	},
	"theme.group.radius": { text: "Radius", note: "Theme group: corner roundness." },
	"theme.group.motion": {
		text: "Motion",
		note: "Theme group: animation curves and durations."
	},
	"theme.tokens.one": {
		text: "{count} token",
		note: "Summary of a theme group on phones: how many colors it has. Singular."
	},
	"theme.tokens.other": {
		text: "{count} tokens",
		note: "Summary of a theme group on phones: how many colors it has. Plural."
	},
	"theme.linked_all": {
		text: "linked to accent",
		note: "Status group summary: every status color follows the accent."
	},
	"theme.unlinked.one": {
		text: "{count} unlinked",
		note: "Status group summary: how many status colors are set by hand. Singular."
	},
	"theme.unlinked.other": {
		text: "{count} unlinked",
		note: "Status group summary: how many status colors are set by hand. Plural."
	},
	"theme.status_text": {
		text: "Linked colors take L and C from accent (on- colors from on-accent) with their own hue.",
		note: "Status group: how a linked color is made. L is lightness, C chroma."
	},
	"theme.mapped": {
		text: "{count} mapped",
		note: "Aliases group summary: how many aliases point at a palette color."
	},
	"theme.mapped_custom": {
		text: "{count} mapped · {custom} custom",
		note: "Aliases group summary, when some aliases have their own color."
	},
	"theme.curves": {
		text: "2 curves",
		note: "Motion group summary: it has two easing curves."
	},
	"theme.curves_ms": {
		text: "2 curves · {durations} ms",
		note: "Motion group summary with the three durations, e.g. '120/200/300'."
	},
	"theme.maps_to": {
		text: "{name} maps to",
		note: "Screen-reader name of an alias's menu; {name} is the alias."
	},
	"theme.custom": {
		text: "Custom…",
		note: "Alias menu option: give the alias its own color."
	},
	"theme.show_fewer": {
		text: "Show fewer",
		note: "Aliases group: show only the first aliases."
	},
	"theme.show_all": {
		text: "Show all {count}",
		note: "Aliases group: show every alias."
	},
	"theme.chroma": {
		text: "Chroma",
		note: "How colorful a color is (the C of oklch)."
	},
	"theme.lightness": {
		text: "Lightness",
		note: "How light a color is (the L of oklch). Also the Layers curve's name."
	},
	"theme.follows_l": {
		text: "Follows lightness",
		note: "Chroma option: chroma is a factor of the lightness."
	},
	"theme.follows_l_short": {
		text: "Follows L",
		note: "The same option, short, on phones."
	},
	"theme.fixed": { text: "Fixed", note: "Chroma or hue option: one set number." },
	"theme.curve": {
		text: "Curve",
		note: "Layers chroma option: chroma follows its own curve across the steps."
	},
	"theme.factor": {
		text: "{label} factor",
		note: "Screen-reader name of a chroma factor box; {label} names the color."
	},
	"theme.c_value": {
		text: "{label} C",
		note: "Screen-reader name of a fixed chroma box; {label} names the color."
	},
	"theme.chroma_factor": {
		text: "Chroma factor",
		note: "Screen-reader name of the layers' chroma factor box."
	},
	"theme.layer_chroma": {
		text: "Layer chroma",
		note: "Screen-reader name of the layers' fixed chroma box."
	},
	"theme.chroma_mode": {
		text: "Chroma mode",
		note: "Screen-reader name of the layers' chroma options."
	},
	"theme.chroma_curve": {
		text: "Chroma curve",
		note: "Name of the layers' chroma curve editor."
	},
	"theme.layer_hue": {
		text: "Layer hue",
		note: "Screen-reader name of the layers' hue options."
	},
	"theme.steps": {
		text: "Steps",
		note: "Layers group: the list of background steps."
	},
	"theme.pinned": {
		text: "pinned",
		note: "Tag on a layer step set by hand instead of from the curve."
	},
	"theme.pin": {
		text: "Pin {name}",
		note: "Screen-reader name of the pin button of a layer step or radius."
	},
	"theme.page_hue": {
		text: "Page hue",
		note: "Hue option: use the page's hue (players can pick their own). Also the preview's hue slider."
	},
	"theme.page_hue_short": { text: "Page", note: "'Page hue', short, on phones." },
	"theme.page_offset": {
		text: "Page hue + offset",
		note: "Hue option: the page's hue turned by some degrees."
	},
	"theme.page_offset_short": {
		text: "+ offset",
		note: "'Page hue + offset', short, on phones."
	},
	"theme.offset": {
		text: "Offset",
		note: "Label of the degrees added to the page hue."
	},
	"theme.offset_degrees": {
		text: "{label} offset in degrees",
		note: "Screen-reader name of the offset box."
	},
	"theme.in_degrees": {
		text: "{label} in degrees",
		note: "Screen-reader name of a fixed hue box."
	},
	"theme.color_hue": {
		text: "{name} hue",
		note: "Screen-reader name of a color's hue options or box; {name} is the color token."
	},
	"theme.color_chroma": {
		text: "{name} chroma",
		note: "Screen-reader name of a color's chroma options; {name} is the color token."
	},
	"theme.color_lightness": {
		text: "{name} lightness",
		note: "Screen-reader name of a color's lightness box."
	},
	"theme.color_alpha": {
		text: "{name} alpha",
		note: "Screen-reader name of a color's opacity box."
	},
	"theme.hand_picked": {
		text: "Hand-picked",
		note: "Button: turn a computed color into a hand-picked one."
	},
	"theme.hand_picked_tag": {
		text: "hand-picked",
		note: "Tag on a color picked by hand, not computed."
	},
	"theme.derive": {
		text: "Derive",
		note: "Button: turn a hand-picked color back into a computed one."
	},
	"theme.across_hues": {
		text: "Across hues",
		note: "Heading over small previews of the theme at six page hues."
	},
	"theme.pick": {
		text: "Pick {label}",
		note: "Screen-reader name of a color picker; {label} is the color token."
	},
	"theme.color_value": {
		text: "{label} value",
		note: "Screen-reader name of a color's text box."
	},
	"theme.out_of_gamut": {
		text: "Outside sRGB: screens without wide gamut show a clipped color.",
		note: "Warning under a color most screens can't show exactly."
	},
	"theme.not_a_color": {
		text: "Not a color. Use hex, rgb(), hsl() or oklch().",
		note: "Error under a color box when the text isn't a color."
	},
	"theme.contrast": {
		text: "Contrast (APCA)",
		note: "Heading of the contrast checks under the preview. APCA is the method's name."
	},
	"theme.contrast_pass": {
		text: "{pass} of {total} pass",
		note: "How many text/background pairs have enough contrast."
	},
	"theme.contrast_pair": {
		text: "{text} on {bg}",
		note: "A failing pair: text token on background token."
	},
	"theme.contrast_needs": {
		text: "Lc {lc} · needs {min}",
		note: "A failing pair's contrast score and the minimum. Lc is APCA's unit."
	},
	"theme.scale": { text: "Scale", note: "Name of the radius curve editor." },
	"theme.radius_px": {
		text: "Radius {step} in px",
		note: "Screen-reader name of a pinned radius box."
	},
	"theme.from": {
		text: "from",
		note: "Curve editor: the first step's value."
	},
	"theme.to": { text: "to", note: "Curve editor: the last step's value." },
	"theme.round": {
		text: "round",
		note: "Curve editor: values are rounded to this step."
	},
	"theme.from_label": {
		text: "{label} from{unit}",
		note: "Screen-reader name of the 'from' box; {unit} is like ' (px)' or empty."
	},
	"theme.to_label": {
		text: "{label} to{unit}",
		note: "Screen-reader name of the 'to' box; {unit} is like ' (px)' or empty."
	},
	"theme.round_label": {
		text: "{label} rounding step",
		note: "Screen-reader name of the 'round' box."
	},
	"theme.curve_label": {
		text: "{label} curve",
		note: "Screen-reader name of a curve editor; {label} names it."
	},
	"theme.start_handle": {
		text: "Start handle",
		note: "Screen-reader name of a curve editor's first drag point."
	},
	"theme.end_handle": {
		text: "End handle",
		note: "Screen-reader name of a curve editor's second drag point."
	},
	"theme.linear": {
		text: "Linear",
		note: "Button that resets a curve to a straight line."
	},
	"theme.link_status": {
		text: "Link {name} to accent",
		note: "Screen-reader name of a status color's link button."
	},
	"theme.linked": { text: "Linked", note: "A status color follows the accent." },
	"theme.unlinked_label": { text: "Unlinked", note: "A status color is set by hand." },
	"theme.hue_word": {
		text: "hue",
		note: "Short label before a status color's hue box."
	},
	"theme.play": { text: "Play", note: "Button that plays an animation sample." },
	"theme.play_name": {
		text: "Play {name}",
		note: "Screen-reader name of a play button; {name} is a curve or duration."
	},
	"theme.durations": {
		text: "Durations",
		note: "Motion group: animation lengths (fast, base, slow)."
	},
	"theme.duration_ms": {
		text: "Duration {name} in ms",
		note: "Screen-reader name of a duration box; {name} is fast, base or slow."
	},
	"theme.with_ease_out": {
		text: "with --ease-out",
		note: "Caption of the duration sample bar: it uses the --ease-out curve."
	},
	"theme.sample.chip": {
		text: "chip press",
		note: "Caption: where the --ease-out curve is used."
	},
	"theme.sample.drawer": {
		text: "drawer slide",
		note: "Caption: where the --ease-drawer curve is used."
	},
	"theme.use.fast": {
		text: "press, hover",
		note: "Where the fast duration is used."
	},
	"theme.use.base": {
		text: "rail, panels",
		note: "Where the base duration is used."
	},
	"theme.use.slow": {
		text: "tabs, navbar",
		note: "Where the slow duration is used."
	},

	"theme.preview": {
		text: "Preview",
		note: "Theme page: the live sample of the draft theme."
	},
	"theme.preview_hue": {
		text: "hue {hue}°",
		note: "Preview header on phones: the sample's page hue."
	},
	"theme.draft_theme": {
		text: "draft theme",
		note: "Next to the Preview title: it shows the draft, not the live theme."
	},
	"theme.preview_hue_label": {
		text: "Preview hue",
		note: "Screen-reader name of the preview's hue slider."
	},
	"theme.preview_hue_value": {
		text: "Preview hue value",
		note: "Screen-reader name of the preview's hue number box."
	},
	"theme.sample.bio": {
		text: "Plays on a Wacom CTL-472, area 72 × 45 mm.",
		note: "Made-up player bio in the theme preview."
	},
	"theme.sample.joined": {
		text: "Joined 3 months ago",
		note: "Made-up caption in the theme preview."
	},
	"theme.sample.display_name": {
		text: "Display name",
		note: "Made-up field label in the theme preview."
	},
	"theme.sample.ghost": {
		text: "Ghost",
		note: "Sample button in the theme preview, named after its style (a borderless button)."
	},
	"theme.sample.link": {
		text: "Link",
		note: "Sample button in the theme preview, named after its style (looks like a link)."
	},
	"theme.sample.tabs": {
		text: "Sample tabs",
		note: "Screen-reader name of the sample tab bar in the theme preview."
	},
	"theme.sample.hover": {
		text: "hover",
		note: "Caption on the sample row that shows the hover color."
	},
	"theme.sample.open_popover": {
		text: "Open popover",
		note: "Sample button in the theme preview that opens a small floating panel."
	},
	"theme.sample.popover": {
		text: "Popover",
		note: "Title of the sample floating panel."
	},
	"theme.sample.popover_text": {
		text: "Rendered inside the preview, so it picks up the draft variables.",
		note: "Text of the sample floating panel."
	},
	"theme.picker.before_now": {
		text: "Before and now",
		note: "Color picker: tooltip of the small split swatch showing the color when the picker opened and the color now."
	},
	"theme.picker.square": {
		text: "{name} lightness and chroma",
		note: "Screen-reader name of the picker's square, where up is lighter and right is more colorful."
	},
	"theme.picker.gamut_note": {
		text: "Striped: most screens can't show it.",
		note: "Under the picker's square: the striped area holds colors most screens can't display."
	},
	"theme.picker.out_of_gamut": {
		text: "This color is outside most screens.",
		note: "Under the picker's square, when the current color (typed or imported) can't be shown on most screens."
	},
	"theme.picker.lightness": {
		text: "Lightness",
		note: "Color picker: label of the lightness slider and field."
	},
	"theme.picker.chroma": {
		text: "Chroma",
		note: "Color picker: label of the chroma (colorfulness) slider and field."
	},
	"theme.picker.alpha": {
		text: "Opacity",
		note: "Color picker: label of the opacity slider and field."
	},
	"theme.picker.from_theme": {
		text: "From this theme",
		note: "Color picker: title over swatches of the theme's own colors; clicking one copies it."
	},
	"theme.picker.css": {
		text: "Any CSS color",
		note: "Color picker: name of the text box that takes hex, rgb(), hsl() or oklch()."
	},
	"theme.picker.follow": {
		text: "Follows my page",
		note: "Color picker: the color moves with the page hue."
	},
	"theme.picker.exact": {
		text: "Exact color",
		note: "Color picker: the color stays exactly as picked."
	},
	"theme.picker.follow_scaled": {
		text: "Moves with your page hue. Intensity scales it.",
		note: "Under 'Follows my page' for layer and text colors."
	},
	"theme.picker.follow_hue": {
		text: "Moves with your page hue.",
		note: "Under 'Follows my page' for colors intensity doesn't touch (accent, status, overlay)."
	},
	"theme.picker.exact_text": {
		text: "Stays exactly as picked.",
		note: "Under 'Exact color'."
	},
	"theme.picker.match_accent": {
		text: "Match accent",
		note: "Status color picker: switch that copies the accent's lightness and chroma, keeping its own hue."
	},
	"theme.picker.match_accent_text": {
		text: "Uses the accent's lightness and chroma at its own hue.",
		note: "Under 'Match accent'."
	},
	"theme.picker.back_to_curve": {
		text: "Back to curve",
		note: "Color picker for a layer set by hand: button that returns the layer to the curve."
	},
	"theme.panel.page_color": {
		text: "Page color",
		note: "Theme panel: section title over the page hue and intensity."
	},
	"theme.panel.intensity": {
		text: "Intensity",
		note: "Theme panel: slider label, how much color the layers and text get (0-200%)."
	},
	"theme.panel.intensity_all": {
		text: "Scales the layers and text. Exact colors stay as picked.",
		note: "Theme panel: under Intensity, when some layer or text colors follow the page."
	},
	"theme.panel.intensity_none": {
		text: "This theme picks every color by hand, so intensity doesn't change it.",
		note: "Theme panel: under Intensity, when every layer and text color is exact."
	},
	"theme.panel.layers": {
		text: "Layers",
		note: "Theme panel: section title over the seven background layers."
	},
	"theme.panel.layers_mode": {
		text: "How the layers are set",
		note: "Theme panel: screen-reader name of the Curve / By hand switch."
	},
	"theme.panel.curve": {
		text: "Curve",
		note: "Theme panel: the layers come from a lightness curve."
	},
	"theme.panel.by_hand": {
		text: "By hand",
		note: "Theme panel: every layer is picked by hand."
	},
	"theme.panel.curve_title": {
		text: "Layer curve",
		note: "Title of the floating curve editor."
	},
	"theme.panel.curve_summary": {
		text: "Lightness {from} → {to}",
		note: "Theme panel: curve card, the lightness of the darkest and the lightest layer."
	},
	"theme.panel.hue_page": {
		text: "Hue: page",
		note: "Theme panel: curve card, the layers use the page hue."
	},
	"theme.panel.hue_offset": {
		text: "Hue: page {offset}",
		note: "Theme panel: curve card, the layers use the page hue moved by {offset} (like +30°)."
	},
	"theme.panel.hue_exact": {
		text: "Hue: {hue}°",
		note: "Theme panel: curve card, the layers use a set hue."
	},
	"theme.panel.layers_follow": {
		text: "Layers follow my page",
		note: "Curve editor: switch, the layer hue moves with the page hue (with an offset)."
	},
	"theme.panel.text_accent": {
		text: "Text and accent",
		note: "Theme panel: section title over text, text-muted, accent and on-accent."
	},
	"theme.panel.status": {
		text: "Status",
		note: "Theme panel: section title over success, warning, error and destructive."
	},
	"theme.panel.overlay": {
		text: "Overlay",
		note: "Theme panel: section title over the dim color behind dialogs."
	},
	"theme.panel.aliases": {
		text: "Advanced: aliases",
		note: "Theme panel: collapsed section of the extra names that point to palette colors."
	},
	"theme.panel.matches_accent": {
		text: "matches accent",
		note: "Theme panel: row value of a status color that copies the accent's lightness and chroma."
	},
	"theme.panel.alias_ref": {
		text: "Points to",
		note: "Theme panel: screen-reader name of an alias's menu of palette colors."
	},
	"theme.panel.undo": {
		text: "Undo",
		note: "Theme panel header button."
	},
	"theme.panel.redo": {
		text: "Redo",
		note: "Theme panel header button."
	},
	"theme.panel.back": {
		text: "Back to the list",
		note: "Theme panel on phones: back arrow from the picker to the list of colors."
	},
	"theme.panel.hard_to_read.one": {
		text: "{count} hard to read",
		note: "Theme panel footer badge: one text and background pair fails the readability check."
	},
	"theme.panel.hard_to_read.other": {
		text: "{count} hard to read",
		note: "Theme panel footer badge: several pairs fail the readability check."
	},
	"theme.panel.contrast_title": {
		text: "Readability",
		note: "Title of the floating list of text and background pairs that are hard to read."
	},
	"theme.row.by_hand": {
		text: "Set by hand",
		note: "Theme panel: dot on a layer row set by hand over the curve."
	}
} as const satisfies Record<string, Entry>;
