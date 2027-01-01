import type { Entry } from "../../core";

export default {
	// --- Player page: saving, Edit toggle, tabs ---
	"profile.saved": {
		text: "Profile saved",
		note: "Toast after a player saved their own player page from the unsaved bar."
	},
	"profile.save_failed": {
		text: "Couldn't save your changes",
		note: "Error toast when saving from the unsaved bar failed without a reason from the server."
	},
	"profile.banner_relogin": {
		text: "Log in again to update your banner.",
		note: "Shown to a player editing their page when their osu! banner couldn't load."
	},
	"profile.edit.off": {
		text: "Edit",
		note: "Toggle above your own player page (or any page, for admins) that shows the edit controls."
	},
	"profile.edit.on": {
		text: "Editing",
		note: "The same Edit toggle while it's on."
	},
	"profile.edit.title": {
		text: "Show the edit controls on this page",
		note: "Tooltip of the Edit toggle on a player page."
	},
	"profile.tab.settings": {
		text: "Settings",
		note: "Button on your own player page that opens the settings window."
	},
	"profile.settings.open_title": {
		text: "Your settings",
		note: "Tooltip of the Settings button on your own player page."
	},
	"profile.settings.group.page": {
		text: "Your page",
		note: "Heading of the first group in the settings window's sidebar; the sections under it are about your profile page."
	},
	"profile.settings.section.links": {
		text: "Links",
		note: "Settings window sidebar: the section for your links."
	},
	"profile.settings.section.visibility": {
		text: "Visibility",
		note: "Settings window sidebar: the section for whether your page is shown."
	},
	"profile.settings.section.colors": {
		text: "Colors",
		note: "Settings window sidebar: the section for your page's color, intensity and theme."
	},
	"profile.settings.section.appearance": {
		text: "Appearance",
		note: "Settings window sidebar: the section for how the site looks to you, animations included."
	},
	"profile.settings.section.sessions": {
		text: "Sessions",
		note: "Settings window sidebar: the section for where you're logged in."
	},
	"profile.settings.sessions.this": {
		text: "This device",
		note: "Sessions section: title of the group with the login you're using now."
	},
	"profile.settings.sessions.other": {
		text: "Other sessions",
		note: "Sessions section: title of the group with your other logins."
	},
	"profile.settings.sessions.hint": {
		text: "See one you don't know? Log it out. The place is a guess and can be wrong, mostly on phone networks.",
		note: "Sessions section: under 'Other sessions'."
	},
	"profile.settings.sessions.name": {
		text: "{browser} on {os}",
		note: "Sessions section: a login's name; {browser} is e.g. Chrome and {os} is e.g. Windows."
	},
	"profile.settings.sessions.unknown_browser": {
		text: "Unknown browser",
		note: "Sessions section: a login's name when neither the browser nor the system is known."
	},
	"profile.settings.sessions.unknown_place": {
		text: "Unknown place",
		note: "Sessions section: shown when a login's city and country aren't known."
	},
	"profile.settings.sessions.used_today": {
		text: "Used today",
		note: "Sessions section: when a session was last used."
	},
	"profile.settings.sessions.used_yesterday": {
		text: "Used yesterday",
		note: "Sessions section: when a session was last used."
	},
	"profile.settings.sessions.used_on": {
		text: "Used {date}",
		note: "Sessions section: when a session was last used; {date} is a short date like Dec 29."
	},
	"profile.settings.sessions.since": {
		text: "Logged in {date}",
		note: "Sessions section: when a session started; {date} is a short date like Dec 29."
	},
	"profile.settings.sessions.logout": {
		text: "Log out",
		note: "Sessions section: button that ends one session."
	},
	"profile.settings.sessions.logout_of": {
		text: "Log out of {name}",
		note: "Sessions section: screen-reader name of a session's Log out button; {name} is e.g. 'Chrome on Windows'."
	},
	"profile.settings.sessions.ended": {
		text: "Session ended",
		note: "Toast after logging out another session."
	},
	"profile.settings.sessions.everywhere": {
		text: "Log out everywhere",
		note: "Sessions section: the row and button that end every session; also the confirm button."
	},
	"profile.settings.sessions.everywhere_hint": {
		text: "Ends every session, this one too.",
		note: "Sessions section: under 'Log out everywhere'."
	},
	"profile.settings.sessions.confirm_title": {
		text: "Log out everywhere?",
		note: "Title of the confirm dialog of 'Log out everywhere'."
	},
	"profile.settings.sessions.confirm_body": {
		text: "You'll have to log in again here too.",
		note: "Text of the confirm dialog of 'Log out everywhere'."
	},
	"profile.settings.sessions.load_failed": {
		text: "Couldn't load your sessions",
		note: "Sessions section: shown when the list couldn't load."
	},
	"profile.settings.retry": {
		text: "Try again",
		note: "Settings window: button that loads a section's data again after it failed."
	},
	"profile.settings.load_failed": {
		text: "Couldn't load your settings",
		note: "Settings window: shown when a section's data, or the window itself, couldn't load."
	},
	"profile.settings.colors.away": {
		text: "Colors are edited on your page, so you can see them change.",
		note: "Settings window, Colors section, opened anywhere other than your own profile."
	},
	"profile.settings.colors.go": {
		text: "Edit on my page",
		note: "Button under that line: opens your profile with Settings on Colors."
	},
	"profile.settings.title": {
		text: "Settings",
		note: "Title of the settings window on your own profile (phone top bar and screen readers)."
	},
	"profile.settings.close": {
		text: "Close settings",
		note: "Screen-reader name of the settings window's close button."
	},
	"profile.settings.saved": {
		text: "Settings saved",
		note: "Toast after the settings window's save bar saves every pending change."
	},
	"profile.settings.back": {
		text: "Back to settings",
		note: "Screen-reader name of the back arrow inside a settings section on phones; it goes back to the list of sections."
	},
	"profile.settings.links.title": {
		text: "Your links",
		note: "Settings window, Links section: title of the group with the links editor."
	},
	"profile.settings.links.text": {
		text: "Shown on your profile under your bio.",
		note: "Settings window, Links section: under the group title."
	},
	"profile.settings.visibility.title": {
		text: "Who sees your page",
		note: "Settings window, Visibility section: title of the group with the Hide my page / Show my page button."
	},
	"profile.settings.visibility.text": {
		text: "Happens right away. You can undo it any time.",
		note: "Settings window, Visibility section: under 'Who sees your page'. Hiding doesn't wait for the save bar."
	},
	"profile.settings.danger.title": {
		text: "Danger zone",
		note: "Settings window, Visibility section: title of the group with delete, shown in the error color."
	},
	"profile.settings.danger.text": {
		text: "Happens right away, after you confirm.",
		note: "Settings window, Visibility section: under 'Danger zone'. Deleting doesn't wait for the save bar."
	},
	"profile.settings.color.title": {
		text: "Page color",
		note: "Settings window, Colors section: title of the group with hue and intensity."
	},
	"profile.settings.color.text": {
		text: "How visitors see your page.",
		note: "Settings window, Colors section: under 'Page color'."
	},
	"profile.settings.intensity_text": {
		text: "How much color the backgrounds and text get. 0% takes the color out of them.",
		note: "Settings window, Colors section: under the Intensity slider's label."
	},
	"profile.settings.intensity_manual": {
		text: "Exact colors in your theme stay as picked.",
		note: "Settings window, Colors section: under the Intensity slider, when the player's theme has some exact (not following the page) background or text colors."
	},
	"profile.settings.intensity_none": {
		text: "Your theme picks every color by hand, so intensity doesn't change it.",
		note: "Settings window, Colors section: under the Intensity slider, when every background and text color in the player's theme is exact."
	},
	"profile.settings.theme.title": {
		text: "Your theme",
		note: "Settings window, Colors section: title of the group about the player's custom theme."
	},
	"profile.settings.theme.text": {
		text: "Full control over every color, in the theme editor over your page.",
		note: "Settings window, Colors section: under 'Your theme'."
	},
	"profile.settings.theme.edit": {
		text: "Edit full theme",
		note: "Button in Settings → Colors that opens the theme editor on your page."
	},
	"profile.settings.theme.custom": {
		text: "Custom theme",
		note: "Settings window, Colors section: label of the row with the button that opens the theme editor."
	},
	"profile.settings.theme.none": {
		text: "You don't have one yet.",
		note: "Settings window, Colors section: under 'Custom theme' when the player has no theme."
	},
	"profile.settings.theme.remove_text": {
		text: "Goes back to hue and intensity only.",
		note: "Settings window, Colors section: under 'Remove theme'. The removal waits for the save bar."
	},
	"profile.settings.theme.site": {
		text: "Use the site's colors",
		note: "Settings window, Colors section: label and button of the row that clears hue, intensity and the custom theme, so the page follows the site's default look."
	},
	"profile.settings.theme.site_text": {
		text: "Clears your hue, intensity and theme. Your page then follows the site's look, even when it changes.",
		note: "Settings window, Colors section: under 'Use the site's colors'. Waits for the save bar."
	},
	"profile.settings.theme.site_on": {
		text: "Your page already follows the site's look.",
		note: "Settings window, Colors section: under 'Use the site's colors' when nothing is set."
	},
	"profile.settings.theme.copy_text": {
		text: 'Shows a "Use this theme" button on your page.',
		note: "Settings window, Colors section: under the switch that lets others copy the theme."
	},
	"profile.settings.motion.title": {
		text: "This browser",
		note: "Settings window, Appearance: heading of the options kept only in this browser."
	},
	"profile.settings.motion.text": {
		text: "Reduced fades things instead of moving them. Applies right away.",
		note: "Under 'Animations' in the Settings window. 'Reduced' is one of its options."
	},
	"profile.settings.others.title": {
		text: "When you visit other pages",
		note: "Settings window, Appearance section: title of the group with the two switches for how other pages look to you."
	},
	"profile.drag.title": {
		text: "Drag to reorder",
		note: "Tooltip of a tab or a skin's drag handle while editing your player page."
	},
	"profile.drag.skin": {
		text: "Drag {name} to reorder",
		note: "Screen-reader name of a skin's drag handle while editing; {name} is the skin name."
	},
	"profile.drag.skins_hint": {
		text: "Sort by Custom (sort:custom), first to last, with no search to drag skins",
		note: "Skins tab while editing, when the skins can't be dragged. 'Custom' is the sort option's name (public.sort.custom); keep 'sort:custom' as written."
	},

	// --- Setup tab: cards ---
	"profile.card.keyboard": {
		text: "Keyboard",
		note: "Title of the keyboard card on the Setup tab."
	},
	"profile.card.tablet": { text: "Tablet", note: "Title of the tablet card on the Setup tab." },
	"profile.card.mouse": { text: "Mouse", note: "Title of the mouse card on the Setup tab." },
	"profile.card.monitor": { text: "Monitor", note: "Title of the monitor card on the Setup tab." },
	"profile.card.in_game": {
		text: "In-game",
		note: "Title of the card with osu!'s own settings (sens, raw input…) on the Setup tab."
	},
	"profile.card.pc": { text: "PC", note: "Title of the computer card on the Setup tab." },
	"profile.add.keyboard": {
		text: "Add keyboard…",
		note: "Button in place of an empty keyboard card while editing the Setup tab."
	},
	"profile.add.tablet": {
		text: "Add tablet…",
		note: "Button in place of an empty tablet card while editing the Setup tab."
	},
	"profile.add.mouse": {
		text: "Add mouse…",
		note: "Button in place of an empty mouse card while editing the Setup tab."
	},
	"profile.add.monitor": {
		text: "Add monitor…",
		note: "Button in place of an empty monitor card while editing the Setup tab."
	},
	"profile.add.in_game": {
		text: "Add in-game settings…",
		note: "Button in place of an empty in-game (osu! settings) card while editing the Setup tab."
	},
	"profile.add.pc": {
		text: "Add PC…",
		note: "Button in place of an empty PC card while editing the Setup tab."
	},

	// --- Setup tab: card editors ---
	"profile.field.model": {
		text: "Model",
		note: "Setup card editor: the device's model name, picked from the catalog or typed."
	},
	"profile.field.color": {
		text: "Color",
		note: "Mouse and keyboard editor: the device's color, picked from the catalog's list or typed."
	},
	"profile.field.not_set": {
		text: "Not set",
		note: "Setup editors: the empty choice of a select (a device's color, the frame limiter)."
	},
	"profile.field.area_w": {
		text: "Area width",
		note: "Tablet editor: the active area's width, in mm."
	},
	"profile.field.area_h": {
		text: "Area height",
		note: "Tablet editor: the active area's height, in mm."
	},
	"profile.field.center_x": {
		text: "Centre X",
		note: "Tablet editor: where the area's centre sits across the tablet, in mm."
	},
	"profile.field.center_y": {
		text: "Centre Y",
		note: "Tablet editor: where the area's centre sits down the tablet, in mm."
	},
	"profile.field.full_w": {
		text: "Full area width",
		note: "Tablet editor: the whole tablet's width, in mm."
	},
	"profile.field.full_h": {
		text: "Full area height",
		note: "Tablet editor: the whole tablet's height, in mm."
	},
	"profile.field.res_w": {
		text: "Resolution width",
		note: "Monitor editor: screen width in pixels."
	},
	"profile.field.res_h": {
		text: "Resolution height",
		note: "Monitor editor: screen height in pixels."
	},
	"profile.editor.from_catalog": {
		text: "From the catalog",
		note: "Setup card editor, under a device picked from the site's device catalog."
	},
	"profile.editor.change": {
		text: "Change",
		note: "Setup card editor: button that unlinks the catalog device so another can be picked."
	},
	"profile.editor.clear": {
		text: "Clear",
		note: "Setup card editor: empties the card (saving then removes it)."
	},
	"profile.editor.main_client": {
		text: "Main client",
		note: "In-game editor: which osu! client the player mostly uses, lazer or stable."
	},
	"profile.editor.main_input": {
		text: "This is my main input",
		note: "Switch on the tablet and mouse editors: the device the player aims with."
	},
	"profile.editor.rt_distance": {
		text: "Distance",
		note: "Keyboard editor: the rapid trigger distance, in mm, shown beside the Rapid trigger switch when press and release are the same."
	},
	"profile.editor.rt_press": {
		text: "Press",
		note: "Keyboard editor: rapid trigger distance on press, in mm, when release differs."
	},
	"profile.editor.rt_release": {
		text: "Release",
		note: "Keyboard editor: rapid trigger distance on release, in mm."
	},
	"profile.editor.split_release": {
		text: "Different release value",
		note: "Keyboard editor: switch to set a separate rapid trigger release distance."
	},
	"profile.editor.drive_type": {
		text: "Drive {n} type",
		note: "PC editor: screen-reader name of a drive's type menu (NVMe, SATA SSD, HDD)."
	},
	"profile.editor.drive_name": {
		text: "Drive {n} name",
		note: "PC editor: screen-reader name of a drive's name box."
	},
	"profile.editor.drive_remove": {
		text: "Remove drive {n}",
		note: "PC editor: screen-reader name of the button that removes a drive."
	},
	"profile.editor.add_drive": { text: "Add drive", note: "PC editor: adds a storage drive." },

	// --- Setup tab: osu! keys editor ---
	"profile.keys.slot": {
		text: "Key {n}",
		note: "Keyboard editor: label of one of the two osu! key slots."
	},
	"profile.keys.press": {
		text: "Press a key or click here…",
		note: "Keyboard editor: a key slot waiting for a key press or mouse click."
	},
	"profile.keys.click_to_record": {
		text: "Click to record",
		note: "Keyboard editor: an empty key slot."
	},
	"profile.keys.recording_label": {
		text: "Key {n}: press a key or click here",
		note: "Screen-reader name of a key slot while it waits for a key."
	},
	"profile.keys.slot_label": {
		text: "Key {n}: {key}. Click to record",
		note: "Screen-reader name of a key slot; {key} is the key it holds, or 'not set'."
	},
	"profile.keys.not_set": {
		text: "not set",
		note: "Put into 'Key 1: not set. Click to record' for an empty slot."
	},
	"profile.keys.name_label": {
		text: "Key {n} name",
		note: "Screen-reader name of the box for typing a key by hand (e.g. pen tap)."
	},
	"profile.keys.placeholder": {
		text: "e.g. Pen tap",
		note: "Placeholder of the box for typing a key by hand."
	},
	"profile.keys.type_instead": {
		text: "Type instead",
		note: "Button next to a key slot that swaps it for a text box."
	},
	"profile.keys.record_instead": {
		text: "Record instead",
		note: "Button next to the key text box that goes back to recording a key."
	},
	"profile.keys.clear": {
		text: "Clear key {n}",
		note: "Screen-reader name of the button that empties a key slot."
	},

	// --- Setup tab: tablet editor ---
	"profile.tablet.model_section": {
		text: "Tablet model",
		note: "Screen-reader name of the tablet editor's model section."
	},
	"profile.tablet.no_area": {
		text: "Enter your area to see it on the tablet",
		note: "Tablet editor, in place of the drawing before an area is entered."
	},
	"profile.tablet.size": {
		text: "Size",
		note: "Tablet editor: row with the area's width × height."
	},
	"profile.tablet.keep_proportions": {
		text: "Keep proportions",
		note: "Tablet editor: switch under Size. While on, changing the width or the height changes the other too."
	},
	"profile.tablet.area_keys": {
		text: "Use the arrow keys to move it.",
		note: "Screen readers: said after the area's size and centre, on the area you can drag in the drawing."
	},
	"profile.tablet.tap_area": {
		text: "Tap the area to move or resize it",
		note: "Tablet editor, under the drawing on phones, until the area is tapped."
	},
	"profile.tablet.undo": {
		text: "Undo",
		note: "Tablet editor: icon button that takes back the last change on the card."
	},
	"profile.tablet.redo": {
		text: "Redo",
		note: "Tablet editor: icon button that puts an undone change back."
	},
	"profile.tablet.centre": {
		text: "Centre",
		note: "Tablet editor: row with the area centre's X, Y."
	},
	"profile.tablet.flip_handedness": {
		text: "Flip for left hand",
		note: "Tablet editor: button beside Rotation that turns the area 180° and mirrors its position."
	},
	"profile.tablet.full_size": {
		text: "Tablet size",
		note: "Tablet editor: folded section for the whole tablet's size."
	},
	"profile.tablet.full_size_hint": {
		text: "For the diagram",
		note: "Tablet editor, next to 'Tablet size' while it's empty: what it's used for."
	},
	"profile.tablet.full_width": {
		text: "Full width",
		note: "Tablet editor: the whole tablet's width, in mm."
	},
	"profile.tablet.full_height": {
		text: "Full height",
		note: "Tablet editor: the whole tablet's height, in mm."
	},
	"profile.tablet.filters": {
		text: "Filters",
		note: "Tablet editor: heading of the OpenTabletDriver filters section."
	},

	// --- Setup tab: OpenTabletDriver import ---
	"profile.import.button": {
		text: "Import",
		note: "Tablet editor: opens the panel to fill the card from an OpenTabletDriver settings.json."
	},
	"profile.import.title": {
		text: "Fill in from OpenTabletDriver",
		note: "Heading of the tablet import panel."
	},
	"profile.import.intro": {
		text: "Pick your settings.json, or drop it anywhere on this window. It's read on your device; only turned-on filters come in.",
		note: "Tablet import panel: what the import does."
	},
	"profile.import.choose": {
		text: "Choose settings.json",
		note: "Tablet import panel: opens the file picker."
	},
	"profile.import.where": {
		text: "Where the file is",
		note: "Tablet import panel: above the settings.json path for the visitor's system."
	},
	"profile.import.copy_path": {
		text: "Copy path",
		note: "Tablet import panel: copies the settings.json path."
	},
	"profile.import.path_copied": {
		text: "Path copied",
		note: "Toast after copying the settings.json path."
	},
	"profile.import.howto_windows": {
		text: "Copy the path, then paste it into the file name box of the file picker.",
		note: "Tablet import panel on Windows: how to open the file."
	},
	"profile.import.howto_mac": {
		text: "Copy the path, then in the file picker press Cmd+Shift+G and paste it.",
		note: "Tablet import panel on macOS: how to open the file."
	},
	"profile.import.howto_linux": {
		text: "Copy the path, then in the file picker press Ctrl+L and paste it.",
		note: "Tablet import panel on Linux: how to open the file."
	},
	"profile.import.drop": {
		text: "Drop settings.json to fill this in",
		note: "Shown over the tablet editor while a file is dragged over it."
	},
	"profile.import.pick_profile": {
		text: "This file has several tablets. Which one is yours?",
		note: "Tablet editor, after importing a settings.json with several tablets, above their names."
	},
	"profile.import.read_failed": {
		text: "Couldn't read that file",
		note: "Error toast when an imported file couldn't be read."
	},
	"profile.import.not_otd": {
		text: "That doesn't look like an OpenTabletDriver settings.json",
		note: "Error toast when the imported file isn't an OpenTabletDriver settings file."
	},
	"profile.import.unknown_tablet": {
		text: "Unknown tablet",
		note: "Name used for a tablet in an imported settings file that doesn't name it."
	},
	"profile.import.filled": {
		text: "Filled in from {name}",
		note: "Toast after importing a settings.json; {name} is the tablet's name."
	},
	"profile.import.linked": {
		text: "Linked to the catalog.",
		note: "Second line of the import toast when the tablet matched one in the device catalog."
	},
	"profile.import.summary.one": {
		text: "Area and {count} filter imported.",
		note: "Second line of the import toast: what came in."
	},
	"profile.import.summary.other": {
		text: "Area and {count} filters imported.",
		note: "Second line of the import toast: what came in."
	},
	"profile.import.undo": {
		text: "Undo",
		note: "Button in the import toast that puts the tablet card back as it was."
	},

	// --- Setup tab: tablet filters editor ---
	"profile.filters.empty": {
		text: "No filters. Most players use one smoothing filter, or none.",
		note: "Tablet editor, filters section with no filters."
	},
	"profile.filters.untitled": {
		text: "Untitled filter",
		note: "Tablet editor: a custom filter with no name yet."
	},
	"profile.filters.remove": {
		text: "Remove {name}",
		note: "Screen-reader name of the button that removes a filter; {name} is the filter's name."
	},
	"profile.filters.remove_untitled": {
		text: "Remove filter",
		note: "Screen-reader name of the button that removes a filter with no name."
	},
	"profile.filters.name": {
		text: "Filter name",
		note: "Tablet editor: name of a custom filter."
	},
	"profile.filters.name_placeholder": {
		text: "e.g. Radial Follow",
		note: "Placeholder of a custom filter's name. Radial Follow is a filter's real name."
	},
	"profile.filters.setting": {
		text: "Setting",
		note: "Tablet editor: column of a custom filter's setting names."
	},
	"profile.filters.value": {
		text: "Value",
		note: "Tablet editor: column of a custom filter's setting values."
	},
	"profile.filters.setting_name": {
		text: "Setting {n} name",
		note: "Screen-reader name of a custom filter setting's name box."
	},
	"profile.filters.setting_value": {
		text: "Setting {n} value",
		note: "Screen-reader name of a custom filter setting's value box."
	},
	"profile.filters.setting_remove": {
		text: "Remove setting {n}",
		note: "Screen-reader name of the button that removes a custom filter setting."
	},
	"profile.filters.add_setting": {
		text: "Add setting",
		note: "Tablet editor: adds a setting to a custom filter."
	},
	"profile.filters.add": {
		text: "Add filter",
		note: "Tablet editor: opens the menu of known filters."
	},
	"profile.filters.custom": {
		text: "Custom filter",
		note: "Last item of the Add filter menu: a filter the site doesn't know, typed by hand."
	},
	"profile.filters.blurb.antichatter": {
		text: "Smoothing that holds the cursor steady when the pen is still",
		note: "Add filter menu: what the Devocub Antichatter filter does."
	},
	"profile.filters.blurb.hawku_smoothing": {
		text: "Simple smoothing with one latency setting",
		note: "Add filter menu: what the Hawku Smoothing filter does."
	},
	"profile.filters.blurb.noise_reduction": {
		text: "Averages the last few reports to cut jitter",
		note: "Add filter menu: what the Hawku Noise Reduction filter does."
	},
	"profile.filters.blurb.temporal_resampler": {
		text: "Resamples reports to a steady rate, with optional prediction",
		note: "Add filter menu: what the Temporal Resampler filter does."
	},

	// --- Setup tab: tablet drawing caption ---
	"profile.diagram.centred": {
		text: "Centred on a {w} × {h} mm tablet",
		note: "Tooltip of the tablet drawing on the Setup tab when the area is centred."
	},
	"profile.diagram.centre_at": {
		text: "Centre at {x} · {y}, on a {w} × {h} mm tablet",
		note: "Tooltip of the tablet drawing; {x} and {y} are like 'X 40 mm' or 'Y centred'."
	},
	"profile.diagram.axis_at": {
		text: "{axis} {value} mm",
		note: "One axis in the tablet drawing's tooltip, e.g. 'X 40 mm'."
	},
	"profile.diagram.axis_centred": {
		text: "{axis} centred",
		note: "One axis in the tablet drawing's tooltip when it isn't set, e.g. 'Y centred'."
	},

	// --- Device types (also the dashboard's device catalog) ---
	"profile.device.tablet": { text: "Tablet", note: "A device type: one tablet." },
	"profile.device.tablets": {
		text: "Tablets",
		note: "A device type, plural: filter and search option for tablets."
	},
	"profile.device.keyboard": { text: "Keyboard", note: "A device type: one keyboard." },
	"profile.device.keyboards": {
		text: "Keyboards",
		note: "A device type, plural: filter and search option for keyboards."
	},
	"profile.device.mouse": { text: "Mouse", note: "A device type: one mouse." },
	"profile.device.mice": {
		text: "Mice",
		note: "A device type, plural: filter and search option for mice."
	},
	"profile.device.monitor": { text: "Monitor", note: "A device type: one monitor." },
	"profile.device.monitors": {
		text: "Monitors",
		note: "A device type, plural: filter and search option for monitors."
	},
	"profile.device.tablet_count.one": {
		text: "{count} tablet",
		note: "Device picker: how many catalog tablets match what was typed."
	},
	"profile.device.tablet_count.other": {
		text: "{count} tablets",
		note: "Device picker: how many catalog tablets match what was typed."
	},
	"profile.device.keyboard_count.one": {
		text: "{count} keyboard",
		note: "Device picker: how many catalog keyboards match what was typed."
	},
	"profile.device.keyboard_count.other": {
		text: "{count} keyboards",
		note: "Device picker: how many catalog keyboards match what was typed."
	},
	"profile.device.mouse_count.one": {
		text: "{count} mouse",
		note: "Device picker: how many catalog mice match what was typed."
	},
	"profile.device.mouse_count.other": {
		text: "{count} mice",
		note: "Device picker: how many catalog mice match what was typed."
	},
	"profile.device.monitor_count.one": {
		text: "{count} monitor",
		note: "Device picker: how many catalog monitors match what was typed."
	},
	"profile.device.monitor_count.other": {
		text: "{count} monitors",
		note: "Device picker: how many catalog monitors match what was typed."
	},

	// --- Skin options (the … menu on a skin while editing) ---
	"profile.skin.options": {
		text: "Options for {name}",
		note: "Screen-reader name of the … button on a skin while editing; {name} is the skin."
	},
	"profile.skin.options_title": {
		text: "Main, hidden and mods",
		note: "Tooltip of the … button on a skin while editing."
	},
	"profile.skin.main": {
		text: "Main skin",
		note: "Skin options: switch that marks the skin as the player's main one."
	},
	"profile.skin.hide": {
		text: "Hide from my page",
		note: "Skin options: switch that hides the skin from the player's list."
	},
	"profile.skin.mods": {
		text: "Mods I use it for",
		note: "Skin options: above the osu! mod buttons (HD, HR, DT…)."
	},
	"profile.skin.save_failed": {
		text: "Couldn't save the skin",
		note: "Error toast when a skin option didn't save."
	},
	"profile.skin.remove": {
		text: "Remove from my profile",
		note: "Skin options: takes the skin off the player's own page. The skin stays on the site."
	},
	"profile.skin.remove_title": {
		text: "Remove {name} from your profile?",
		note: "Title of the confirm dialog before removing a skin from your own page; {name} is the skin."
	},
	"profile.skin.remove_text": {
		text: "The skin stays on the site, so you can add it back later.",
		note: "Text of the confirm dialog before removing a skin from your own page."
	},
	"profile.skin.remove_confirm": {
		text: "Remove",
		note: "Confirm button of the dialog that removes a skin from your own page."
	},
	"profile.skin.removed": {
		text: "Removed {name} from your profile",
		note: "Toast after removing a skin from your own page; {name} is the skin."
	},
	"profile.skin.remove_failed": {
		text: "Couldn't remove the skin",
		note: "Error toast when removing a skin from your own page failed."
	},

	// --- Add skin (the card at the end of the Skins tab while editing your own page) ---
	"profile.add_skin.card": {
		text: "Add skin",
		note: "Card at the end of your own Skins tab while editing; opens a search of the site's skins."
	},
	"profile.add_skin.title": {
		text: "Add a skin",
		note: "Title of the dialog that adds one of the site's skins to your own page."
	},
	"profile.add_skin.search": {
		text: "Search skins by name or author",
		note: "Placeholder of the search in the Add a skin dialog."
	},
	"profile.add_skin.added": {
		text: "Added",
		note: "Add a skin dialog: badge on skins already on your page, which can't be picked again."
	},
	"profile.add_skin.pick": {
		text: "Add {name}",
		note: "Add a skin dialog: screen-reader name of a skin you can add; {name} is the skin."
	},
	"profile.add_skin.done": {
		text: "Added {name} to your profile",
		note: "Toast after adding a skin to your own page; {name} is the skin."
	},
	"profile.add_skin.failed": {
		text: "Couldn't add the skin",
		note: "Error toast when adding a skin to your own page failed."
	},
	"profile.add_skin.none": {
		text: "No skins match your search",
		note: "Add a skin dialog: shown when the search finds nothing."
	},
	"profile.add_skin.missing": {
		text: "Your skin isn't here?",
		note: "Add a skin dialog, below the results; followed by the link profile.add_skin.request."
	},
	"profile.add_skin.request": {
		text: "Make a request",
		note: "Add a skin dialog: link after 'Your skin isn't here?' that opens the skin request form."
	},

	// --- Skin requests (the request form and the pending cards on your own Skins tab) ---
	"profile.request.title": {
		text: "Request a skin",
		note: "Title of the dialog where a player asks for a skin the site doesn't have yet."
	},
	"profile.request.intro": {
		text: "Send us the skin and a few screenshots. Once a moderator approves it, it's added to the site and to your profile.",
		note: "Request a skin dialog: short text under the title."
	},
	"profile.request.name": {
		text: "Name",
		note: "Request a skin dialog: label of the skin name field."
	},
	"profile.request.author": {
		text: "Author",
		note: "Request a skin dialog: label of the optional skin author field."
	},
	"profile.request.optional": {
		text: "optional",
		note: "Request a skin dialog: small word after an optional field or screenshot label."
	},
	"profile.request.link": {
		text: "Download link",
		note: "Request a skin dialog: label of the skin's download link field."
	},
	"profile.request.link_notice": {
		text: "Make the link shareable with anyone, or we can't download it.",
		note: "Request a skin dialog: notice under the download link field (e.g. Google Drive sharing)."
	},
	"profile.request.screenshots": {
		text: "Screenshots",
		note: "Request a skin dialog: heading of the six labelled screenshot slots."
	},
	"profile.request.slot.gameplay_1": {
		text: "Gameplay 1",
		note: "Request a skin dialog: screenshot slot label, a first gameplay screenshot (required)."
	},
	"profile.request.slot.gameplay_2": {
		text: "Gameplay 2",
		note: "Request a skin dialog: screenshot slot label, a second gameplay screenshot."
	},
	"profile.request.slot.song_select": {
		text: "Song select",
		note: "Request a skin dialog: screenshot slot label, the song select screen (required)."
	},
	"profile.request.slot.mods": {
		text: "Mods",
		note: "Request a skin dialog: screenshot slot label, the mod select screen."
	},
	"profile.request.slot.result_top": {
		text: "Result (top)",
		note: "Request a skin dialog: screenshot slot label, the top of the results screen."
	},
	"profile.request.slot.result_bottom": {
		text: "Result (bottom)",
		note: "Request a skin dialog: screenshot slot label, the bottom of the results screen."
	},
	"profile.request.drop": {
		text: "Drop or pick an image",
		note: "Request a skin dialog: text inside an empty screenshot slot."
	},
	"profile.request.pick": {
		text: "Pick a screenshot for {slot}",
		note: "Request a skin dialog: screen-reader name of an empty slot; {slot} is the slot label."
	},
	"profile.request.replace": {
		text: "Replace the screenshot for {slot}",
		note: "Request a skin dialog: screen-reader name of a filled slot; {slot} is the slot label."
	},
	"profile.request.clear": {
		text: "Remove the screenshot for {slot}",
		note: "Request a skin dialog: screen-reader name of the remove button on a filled slot; {slot} is the slot label."
	},
	"profile.request.bad_image": {
		text: "{slot}: that file isn't an image we can read",
		note: "Error toast when a file dropped in a screenshot slot can't be used; {slot} is the slot label. The other slots stay as they were."
	},
	"profile.request.limit_note": {
		text: "Up to 3 requests waiting at a time",
		note: "Request a skin dialog: note next to the Send button about the pending request limit."
	},
	"profile.request.limit_reached": {
		text: "You have 3 requests waiting. Wait for one to be reviewed, or cancel one.",
		note: "Request a skin dialog: shown instead of the limit note when the player already has 3 pending requests; Send is off."
	},
	"profile.request.send": {
		text: "Send request",
		note: "Request a skin dialog: the send button."
	},
	"profile.request.sending": {
		text: "Sending",
		note: "Request a skin dialog: the send button while screenshots upload and the request is sent."
	},
	"profile.request.sent": {
		text: "Request sent. You'll hear back in your inbox.",
		note: "Toast after a skin request was sent."
	},
	"profile.request.failed": {
		text: "Couldn't send the request",
		note: "Error toast when sending a skin request failed without a reason from the server."
	},
	"profile.request.upload_failed": {
		text: "Couldn't upload the screenshots",
		note: "Error toast when the request's screenshots failed to upload."
	},
	"profile.request.pending": {
		text: "Pending",
		note: "Badge on a skin request card on your own Skins tab while it waits for review."
	},
	"profile.request.cancel": {
		text: "Cancel request",
		note: "Button on a pending skin request card on your own Skins tab."
	},
	"profile.request.cancel_title": {
		text: "Cancel this request?",
		note: "Title of the confirm dialog before cancelling a pending skin request."
	},
	"profile.request.cancel_text": {
		text: "{name} and its screenshots will be removed.",
		note: "Confirm dialog text before cancelling a skin request; {name} is the requested skin."
	},
	"profile.request.keep": {
		text: "Keep it",
		note: "Confirm dialog's cancel button when cancelling a skin request (keeps the request)."
	},
	"profile.request.cancelled": {
		text: "Request cancelled",
		note: "Toast after cancelling a pending skin request."
	},
	"profile.request.cancel_failed": {
		text: "Couldn't cancel the request",
		note: "Error toast when cancelling a skin request failed without a reason from the server."
	},

	// --- About and bio ---
	"profile.bio.hint": {
		text: "A line or two beside your skins. The long version goes in the About tab.",
		note: "Help under the short bio's text box in Edit mode."
	},
	"profile.sidebar.edit_links": {
		text: "Edit links",
		note: "Button beside the Links heading in Edit mode; opens Settings on Links."
	},
	"profile.sidebar.add_links": {
		text: "Add links",
		note: "Button under the Links heading in Edit mode when the player has no links yet; opens Settings on Links."
	},
	"profile.bio.too_long": {
		text: "Your bio is too long",
		note: "Error toast when saving a bio over the length limit."
	},
	"profile.description.label": {
		text: "Description",
		note: "Screen-reader name of the About tab's text box while editing."
	},
	"profile.bio_editor.write": {
		text: "Write",
		note: "Phone-only switch above the description editor: shows the editor."
	},
	"profile.bio_editor.preview": {
		text: "Preview",
		note: "Phone-only switch above the description editor: shows the rendered description."
	},
	"profile.bio_editor.preview_label": {
		text: "Preview of your description",
		note: "Screen-reader name of the live preview beside the description editor."
	},
	"profile.bio_editor.help": {
		text: "Formatting help",
		note: "Button above the description editor that opens the list of every tag."
	},
	"profile.bio_editor.help_intro": {
		text: "Type [ in the editor for suggestions. Every tag:",
		note: "First line of the Formatting help popover."
	},
	"profile.bio_editor.insert": {
		text: "Insert",
		note: "Button under a tag's example in Formatting help: puts the example at the cursor."
	},
	"profile.bio_editor.ours": {
		text: "BR Skins Hub only",
		note: "Badge on tags and settings osu! doesn't have, in Formatting help."
	},
	"profile.bio_editor.icons": {
		text: "Insert icon",
		note: "Button above the description editor that opens the icon picker."
	},
	"profile.bio_editor.icons_search": {
		text: "Search icons",
		note: "Screen-reader name of the icon picker's search field."
	},
	"profile.bio_editor.icons_search_placeholder": {
		text: "Search icons…",
		note: "Placeholder of the icon picker's search field."
	},
	"profile.bio_editor.icons_loading": {
		text: "Loading icons…",
		note: "Shown in the icon picker while the icon set loads."
	},
	"profile.bio_editor.icons_none": {
		text: "No icon matches “{query}”",
		note: "Shown in the icon picker when the search finds nothing."
	},
	"profile.bio_editor.icons_osu": {
		text: "osu!",
		note: "Heading of the osu! icons and flags in the icon picker."
	},
	"profile.bio_editor.icons_site": {
		text: "Site icons",
		note: "Heading of the Lucide icons in the icon picker."
	},
	"profile.bio_editor.icons_more": {
		text: "Search by tag on lucide.dev",
		note: "Link at the bottom of the icon picker to the Lucide icon site, which searches by tag."
	},
	"profile.bio_editor.insert_icon": {
		text: "Insert {name}",
		note: "Screen-reader name of an icon in the icon picker."
	},
	"profile.bio_editor.import": {
		text: "Import from osu!",
		note: "Button above the description editor: replaces the text with the player's osu! userpage."
	},
	"profile.bio_editor.import_confirm": {
		text: "Replace your description with your osu! userpage?",
		note: "Title of the confirm before importing the osu! userpage over existing text."
	},
	"profile.bio_editor.import_confirm_body": {
		text: "Nothing is saved until you press Save changes, and Reset brings your text back.",
		note: "Text of the confirm before importing the osu! userpage."
	},
	"profile.bio_editor.import_confirm_yes": {
		text: "Replace",
		note: "Confirm button of the import confirm."
	},
	"profile.bio_editor.imported": {
		text: "Imported your osu! userpage",
		note: "Toast after importing the osu! userpage into the editor."
	},
	"profile.bio_editor.import_failed": {
		text: "Couldn't import your osu! userpage",
		note: "Error toast when the import fails without a reason from the server."
	},
	"profile.bio_editor.format": {
		text: "Format",
		note: "Button above the description editor: puts block tags on their own lines, indented."
	},
	"profile.bio_editor.format_hint": {
		text: "Tidy the layout (Shift+Alt+F). The page looks the same.",
		note: "Tooltip of the Format button."
	},
	"profile.bio_editor.auto_format": {
		text: "Auto-format",
		note: "Switch above the description editor: formats after a paste or an Insert from Formatting help."
	},
	"profile.bio_editor.vim": {
		text: "Vim",
		note: "Label of the switch that turns on Vim keys in the description editor."
	},
	"profile.description.too_long": {
		text: "Your description is too long",
		note: "Error toast when saving an About text over the length limit."
	},

	// --- Settings tab ---
	"profile.theme.intensity": {
		text: "Intensity",
		note: "Theme card: slider for how strong the page color is. 0% is grey, 100% is normal."
	},
	"profile.theme.based_on": {
		text: "Based on {name}'s theme",
		note: "Theme card: shown when the theme was copied from another player. {name} is their osu! username."
	},
	"profile.theme.create": {
		text: "Build a theme",
		note: "Theme card button: opens the theme editor when the player has no theme yet."
	},
	"profile.theme.edit": {
		text: "Edit theme",
		note: "Theme card button: opens the theme editor."
	},
	"profile.theme.remove": {
		text: "Remove theme",
		note: "Theme card button, and the confirm button of its dialog."
	},
	"profile.theme.copy": {
		text: "Use this theme",
		note: "Button on another player's profile: copies their theme to your page. Also the confirm button."
	},
	"profile.theme.copy_title": {
		text: "Use {name}'s theme?",
		note: "Title of the confirmation before copying a theme. {name} is the player whose theme it is."
	},
	"profile.theme.copy_text": {
		text: "Your theme and your hue will be replaced by {name}'s. Later changes they make won't follow.",
		note: "Body of the confirmation before copying a theme. {name} is the player whose theme it is."
	},
	"profile.theme.copied": {
		text: "Theme copied to your page",
		note: "Success toast after copying another player's theme."
	},
	"profile.theme.copied_view": {
		text: "View my page",
		note: "Action on the copy success toast: opens the player's own profile."
	},
	"profile.theme.copy_failed": {
		text: "Couldn't copy the theme",
		note: "Error toast when copying a theme failed without a specific reason."
	},
	"profile.theme.copyable": {
		text: "Allow others to copy my theme",
		note: "Theme card: switch that lets other players copy this theme. Saves at once."
	},
	"profile.theme.save_failed": {
		text: "Couldn't save your theme",
		note: "Error toast when the copy switch didn't save."
	},
	"profile.theme.contrast_notice": {
		text: "Saved. Some text may be hard to read.",
		note: "Warning toast after saving a theme where some text/background pairs have low contrast."
	},
	"profile.theme_editor.title": {
		text: "Theme editor",
		note: "Heading of the theme editor panel on the profile page."
	},
	"profile.theme_editor.title_staff": {
		text: "{name}'s theme",
		note: "Theme editor heading when staff edit another player's theme. {name} is their osu! username."
	},
	"profile.theme_editor.reset": {
		text: "Reset to site default",
		note: "Theme editor menu item: replace the draft with the site's colors."
	},
	"profile.theme_editor.reset_text": {
		text: "The draft goes back to the site's colors. Nothing changes until you save.",
		note: "Body of the confirmation before resetting the theme draft."
	},
	"profile.theme_editor.discard_title": {
		text: "Discard your theme changes?",
		note: "Confirmation when closing or leaving the theme editor with unsaved changes."
	},
	"profile.theme_editor.discard_text": {
		text: "Your edits to the theme haven't been saved.",
		note: "Body of the discard confirmation."
	},
	"profile.theme_editor.discard": {
		text: "Discard",
		note: "Confirm button of the discard confirmation."
	},
	"profile.theme_editor.minimize": {
		text: "Minimize the theme editor",
		note: "Screen-reader name of the phone drawer's handle; tapping it shrinks the editor to a pill."
	},
	"profile.theme_editor.restore": {
		text: "Theme editor",
		note: "The small pill at the bottom of the screen on phones; tapping it reopens the editor."
	},
	"profile.theme_editor.more": {
		text: "More: import, export, reset",
		note: "Screen-reader name of the theme editor's ⋯ menu."
	},
	"profile.theme_editor.saved": {
		text: "Theme saved",
		note: "Toast after saving a theme."
	},
	"profile.theme_editor.save_failed": {
		text: "Couldn't save the theme",
		note: "Error toast when saving from the theme editor failed."
	},
	"profile.page.hide": {
		text: "Hide my page",
		note: "Button: hides the page from everyone but the player."
	},
	"profile.page.show": {
		text: "Show my page",
		note: "Button: makes a hidden page visible again."
	},
	"profile.page.hide_hint": {
		text: "Hidden pages look like they don't exist to everyone but you.",
		note: "Text next to the Hide my page button."
	},
	"profile.page.hidden_hint": {
		text: "Your page is hidden. Only you can see it.",
		note: "Text next to the Show my page button while the page is hidden."
	},
	"profile.page.hidden_banner": {
		text: "Your page is hidden. Only you can see it.",
		note: "Banner on top of the player's own page while it's hidden."
	},
	"profile.page.hidden_toast": {
		text: "Your page is hidden",
		note: "Toast after hiding the page."
	},
	"profile.page.shown_toast": {
		text: "Your page is visible again",
		note: "Toast after showing a hidden page."
	},
	"profile.page.delete": {
		text: "Delete my page",
		note: "Destructive button that starts deleting the player's own page."
	},
	"profile.page.delete_hint": {
		text: "To get it back after deleting, message the site owner within {days} days.",
		note: "Text next to the Delete my page button; {days} is the number of days."
	},
	"profile.page.delete_confirm_title": {
		text: "Delete your page?",
		note: "First confirmation before deleting the page."
	},
	"profile.page.delete_confirm_body": {
		text: "Your skins, setup and links leave the site. You have {days} days to ask the site owner to bring it back.",
		note: "Body of the first delete confirmation; {days} is the number of days."
	},
	"profile.page.delete_continue": {
		text: "Continue",
		note: "Button in the first delete confirmation that leads to the second step."
	},
	"profile.page.delete_type_title": {
		text: "Type your username to delete",
		note: "Title of the second delete step."
	},
	"profile.page.delete_type_body": {
		text: "Type {name} to confirm.",
		note: "Body of the second delete step; {name} is the player's osu! username."
	},
	"profile.page.delete_type_label": {
		text: "Your osu! username",
		note: "Accessible label of the username field in the second delete step."
	},
	"profile.page.deleted_toast": {
		text: "Your page was deleted",
		note: "Toast after the page was deleted."
	},
	"profile.prefs.my_color": {
		text: "My theme is my site theme",
		note: "Preferences card: switch to use your page's theme on the whole site."
	},
	"profile.prefs.my_color_hint": {
		text: "Use your theme on every page, except other players' profiles.",
		note: "Preferences card: under 'My theme is my site theme'."
	},
	"profile.prefs.replace_others": {
		text: "Replace other players' themes",
		note: "Preferences card: switch to show your theme on other players' pages too."
	},
	"profile.prefs.replace_others_hint": {
		text: "Other players' pages show your theme instead of theirs. Needs the switch above.",
		note: "Preferences card: under 'Replace other players' themes'."
	},

	// --- Links editor (also the dashboard's player page) ---
	"profile.links.blank": {
		text: "Fill in or remove the blank link",
		note: "Error toast when saving links with an empty row."
	},
	"profile.links.type": {
		text: "Link type",
		note: "Links editor: screen-reader name of the menu with X, Twitch, YouTube…"
	},
	"profile.links.custom": {
		text: "Custom",
		note: "Links editor, link type menu: any other site."
	},
	"profile.links.link": { text: "Link", note: "Links editor: screen-reader name of a link's box." },
	"profile.links.placeholder": {
		text: "URL or username",
		note: "Links editor: placeholder of a link's box."
	},
	"profile.links.remove": {
		text: "Remove link",
		note: "Links editor: screen-reader name of a row's delete button."
	},
	"profile.links.empty": { text: "No links yet.", note: "Links editor with no links." },
	"profile.links.blank_hint": {
		text: "Fill in or remove the empty link before saving.",
		note: "Links editor: under the rows while one is empty."
	},
	"profile.links.add": { text: "Add link", note: "Links editor: adds a link row." },

	// --- Unsaved bar (player page and dashboard) ---
	"profile.unsaved.message": {
		text: "Careful — you have unsaved changes!",
		note: "Bar at the bottom of the screen while there are unsaved edits."
	},
	"profile.unsaved.reset": {
		text: "Reset",
		note: "Unsaved bar: throws the edits away."
	},
	"profile.unsaved.save": {
		text: "Save changes",
		note: "Unsaved bar: saves the edits."
	},
	"profile.unsaved.saving": {
		text: "Saving",
		note: "Unsaved bar while saving (the button, and the status line followed by '…')."
	},

	// --- Player page: the rendered description (BBCode) ---
	"profile.bio.wrote": {
		text: "{name} wrote:",
		note: "Above a quote in a player's description, written [quote=name]; {name} is who they quote."
	},
	"profile.bio.spoilerbox": {
		text: "SPOILER",
		note: "Title of a folded box in a player's description written [spoilerbox], like osu!'s."
	},
	"profile.bio.show_spoiler": {
		text: "Show spoiler",
		note: "Screen-reader name of a hidden spoiler in a player's description; clicking reveals it."
	},
	"profile.bio.youtube": {
		text: "YouTube video",
		note: "Screen-reader title of a YouTube video embedded in a player's description."
	},

	// --- Description tag reference (Formatting help, editor autocomplete, Docs) ---
	"bio.ref.group.text": {
		text: "Text",
		note: "Group title in the description tag reference (Formatting help, Docs)."
	},
	"bio.ref.b.does": {
		text: "Bold, italic, underline and strikethrough. [strike] works like [s].",
		note: "What the [b] [i] [u] [s] description tag does, in the tag reference."
	},
	"bio.ref.size.does": {
		text: "Text size, as a percent of normal.",
		note: "What the [size] description tag does, in the tag reference."
	},
	"bio.ref.size.number": {
		text: "30 to 200; outside that it's clamped",
		note: "Options for the =number setting of [size], in the tag reference."
	},
	"bio.ref.color.does": {
		text: "Text color. Kept readable on every theme: too dark or too light shifts toward the text color.",
		note: "What the [color] description tag does, in the tag reference."
	},
	"bio.ref.color.color": {
		text: "#rgb, #rrggbb, or a name like red, pink, gold",
		note: "Options for the =color setting of [color], in the tag reference."
	},
	"bio.ref.c.does": {
		text: "Inline code, in a monospace font.",
		note: "What the [c] description tag does, in the tag reference."
	},
	"bio.ref.spoiler.does": {
		text: "Hidden text, revealed by clicking it.",
		note: "What the [spoiler] description tag does, in the tag reference."
	},
	"bio.ref.br.does": {
		text: "A line break. Use it where a block would swallow the line breaks around it. Lowercase only, so [BR] stays text.",
		note: "What the [br] description tag does, in the tag reference."
	},
	"bio.ref.icon.does": {
		text: "An icon inside text. No closing tag.",
		note: "What the [icon] description tag does, in the tag reference."
	},
	"bio.ref.icon.name": {
		text: "a Lucide icon (heart, star, …), mode-osu, mode-taiko, mode-catch, mode-mania, or flag-xx (flag-br, flag-pt, …)",
		note: "Options for the =name setting of [icon], in the tag reference."
	},
	"bio.ref.group.blocks": {
		text: "Blocks",
		note: "Group title in the description tag reference (Formatting help, Docs)."
	},
	"bio.ref.heading.does": {
		text: "A heading. Line breaks and indentation around blocks never add space.",
		note: "What the [heading] description tag does, in the tag reference."
	},
	"bio.ref.heading.level": {
		text: "none (largest), 2 or 3",
		note: "Options for the =level setting of [heading], in the tag reference."
	},
	"bio.ref.notice.does": {
		text: "A box that sets text apart. Notices nest, each plain one a layer lighter.",
		note: "What the [notice] description tag does, in the tag reference."
	},
	"bio.ref.notice.type": {
		text: "info, warning, danger or success: a color and its icon",
		note: "Options for the type setting of [notice], in the tag reference."
	},
	"bio.ref.notice.color": {
		text: "a hue from 0 to 360; overrides the type's color",
		note: "Options for the color setting of [notice], in the tag reference."
	},
	"bio.ref.notice.icon": {
		text: "any icon name, or none to remove the type's icon",
		note: "Options for the icon setting of [notice], in the tag reference."
	},
	"bio.ref.title.does": {
		text: "A notice's title, written first inside it.",
		note: "What the [title] description tag does, in the tag reference."
	},
	"bio.ref.box.does": {
		text: "A folded section, closed until clicked. The title can hold other tags.",
		note: "What the [box] description tag does, in the tag reference."
	},
	"bio.ref.box.title": {
		text: "any text, BBCode included; may be empty",
		note: "Options for the =title setting of [box], in the tag reference."
	},
	"bio.ref.spoilerbox.does": {
		text: "A folded section titled SPOILER.",
		note: "What the [spoilerbox] description tag does, in the tag reference."
	},
	"bio.ref.centre.does": {
		text: "Aligns what's inside.",
		note: "What the [centre] [left] [right] description tag does, in the tag reference."
	},
	"bio.ref.list.does": {
		text: "A list; each [*] starts an item. Text before the first [*] is the list's title.",
		note: "What the [list] description tag does, in the tag reference."
	},
	"bio.ref.list.anything": {
		text: "numbered list; leave it off for bullets",
		note: "Options for the =anything setting of [list], in the tag reference."
	},
	"bio.ref.quote.does": {
		text: "A quote, with who said it.",
		note: "What the [quote] description tag does, in the tag reference."
	},
	"bio.ref.quote.name": {
		text: 'optional; shows "name wrote:"',
		note: "Options for the =name setting of [quote], in the tag reference."
	},
	"bio.ref.code.does": {
		text: "A code block that keeps its spacing. With a language, it's labeled and colored.",
		note: "What the [code] description tag does, in the tag reference."
	},
	"bio.ref.code.lang": {
		text: "a file extension: ts, js, json, css, html, py, lua, ini (skin.ini), cfg, yml, c, cpp, cs, rs, go, sql, …; others show as typed",
		note: "Options for the lang setting of [code], in the tag reference."
	},
	"bio.ref.group.links_and_media": {
		text: "Links and media",
		note: "Group title in the description tag reference (Formatting help, Docs)."
	},
	"bio.ref.url.does": {
		text: "A link, opened in a new tab. Only http and https links work; others keep just the text.",
		note: "What the [url] description tag does, in the tag reference."
	},
	"bio.ref.url.address": {
		text: "optional; without it, the text is the address",
		note: "Options for the =address setting of [url], in the tag reference."
	},
	"bio.ref.email.does": {
		text: "An email link.",
		note: "What the [email] description tag does, in the tag reference."
	},
	"bio.ref.email.address": {
		text: "optional; without it, the text is the address",
		note: "Options for the =address setting of [email], in the tag reference."
	},
	"bio.ref.profile.does": {
		text: "A link to an osu! profile.",
		note: "What the [profile] description tag does, in the tag reference."
	},
	"bio.ref.profile.id": {
		text: "optional user id; without it, the text is the username",
		note: "Options for the =id setting of [profile], in the tag reference."
	},
	"bio.ref.button.does": {
		text: "A link drawn as a button.",
		note: "What the [button] description tag does, in the tag reference."
	},
	"bio.ref.button.address": {
		text: "http or https link",
		note: "Options for the =address setting of [button], in the tag reference."
	},
	"bio.ref.button.icon": {
		text: "optional icon name, written after the address",
		note: "Options for the icon setting of [button], in the tag reference."
	},
	"bio.ref.img.does": {
		text: "An image, never wider than the page. Loads as you scroll to it.",
		note: "What the [img] description tag does, in the tag reference."
	},
	"bio.ref.imagemap.does": {
		text: "An image with clickable areas. First line: the image. Then one area per line: left top width height (percents), a link or #, and an optional title.",
		note: "What the [imagemap] description tag does, in the tag reference."
	},
	"bio.ref.youtube.does": {
		text: "A YouTube video, by its id. Past five videos, the rest become links.",
		note: "What the [youtube] description tag does, in the tag reference."
	},
	"bio.ref.audio.does": {
		text: "An audio player; nothing loads until play is pressed.",
		note: "What the [audio] description tag does, in the tag reference."
	}
} as const satisfies Record<string, Entry>;
