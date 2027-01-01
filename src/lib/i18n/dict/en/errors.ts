import type { Entry } from "../../core";

// Convex functions throw these keys with fail(status, key, params); errors.test.ts checks that
// every key they use is here. The server turns them into the error toast's text.
export default {
	// --- General ---
	"errors.unexpected": {
		text: "Something went wrong (ref {ref})",
		note: "Error page or toast after a crash. {ref} is a short code to look up in the logs; keep it in the text."
	},
	"errors.not_found": {
		text: "Not found",
		note: "Error page for an address that doesn't exist, or a toast when the thing asked for doesn't exist."
	},
	"errors.request_failed": {
		text: "Request failed ({status})",
		note: "Error toast when the server answered with an error but no message; {status} is the HTTP code, e.g. 500."
	},
	"errors.rate_limited": {
		text: "Too many requests, try again in {seconds}s",
		note: "Error toast after too many requests in a short time; {seconds} is how long to wait."
	},

	// --- Access ---
	"errors.access.login": {
		text: "You need to log in first",
		note: "Error toast when someone logged out tries to change something."
	},
	"errors.access.denied": {
		text: "You don't have access",
		note: "Error toast when someone tries something their role doesn't allow."
	},
	"errors.access.owner_from_env": {
		text: "The Owner is set in the site's environment, so their role can't be changed here",
		note: "Error toast on the Team page when adding the Owner as an Admin or Moderator."
	},
	"errors.access.server_secret": {
		text: "Invalid server secret",
		note: "Server misconfiguration: the site and the database disagree on the shared secret. Rarely seen."
	},
	"errors.player.no_own_page": {
		text: "You don't have a page to change",
		note: "Error toast when someone without a player page tries to hide or delete one."
	},
	"errors.player.username_mismatch": {
		text: "That's not your osu! username",
		note: "Error toast when the name typed to confirm deleting a page doesn't match."
	},
	"errors.access.own_profile": {
		text: "You can only edit your own profile",
		note: "Error toast when someone saves a profile that isn't theirs."
	},
	"errors.access.own_setup": {
		text: "You can only edit your own setup",
		note: "Error toast when someone saves a Setup tab that isn't theirs."
	},
	"errors.access.own_skins": {
		text: "You can only edit your own skins",
		note: "Error toast when someone changes a skin on a profile that isn't theirs (main, hidden, mods)."
	},
	"errors.access.own_skins_order": {
		text: "You can only reorder your own skins",
		note: "Error toast when someone reorders the skins of a profile that isn't theirs."
	},
	"errors.access.own_requests": {
		text: "You need a profile to request skins",
		note: "Error toast when someone without a player profile sends, cancels or lists skin requests."
	},
	"errors.request.limit": {
		text: "You already have 3 requests waiting.",
		note: "Error toast when a player sends a 4th skin request while 3 are still waiting for review."
	},
	"errors.request.too_many_uploads": {
		text: "Too many screenshots uploaded without sending a request. Try again in an hour.",
		note: "Refusal when a player uploads many skin request screenshots but never sends the request."
	},
	"errors.request.reason_too_long": {
		text: "The reason can be at most 300 characters.",
		note: "Error toast when a moderator declines a skin request with a reason over 300 characters."
	},
	"errors.request.bad_image": {
		text: "One of the screenshots wasn't uploaded by you.",
		note: "Error toast when a skin request carries a screenshot URL the sender didn't upload."
	},
	"errors.request.too_long": {
		text: "That's too long.",
		note: "Error toast when a skin request's name or author is over 100 characters, or its download link over 2048."
	},
	"errors.request.not_found": {
		text: "This request is gone.",
		note: "Error toast when a skin request was already handled or cancelled."
	},

	// --- Themes ---
	"errors.theme.too_large": {
		text: "That theme is too big to save",
		note: "Error toast when a saved or imported color theme goes over the size limit (32 KB)."
	},
	"errors.theme.not_found": {
		text: "That theme can't be copied",
		note: "Error toast when copying another player's theme, but they hid their page, have no theme or stopped allowing copies."
	},
	"errors.theme.copy_self": {
		text: "You can't copy your own theme",
		note: "Error toast when someone tries to copy a theme from their own page."
	},
	"errors.theme.bad_chroma": {
		text: "That color strength isn't a valid number",
		note: "Error toast when the color strength slider sends something that isn't a number."
	},
	"errors.prefs.needs_site_theme": {
		text: "Turn on your color across the site first",
		note: "Error toast when someone tries to show their theme on other players' pages while their own color across the site is off."
	},

	// --- Players and skins ---
	"errors.player.not_found": {
		text: "Player not found",
		note: "Error toast when the player being changed no longer exists."
	},
	"errors.player.deleted": {
		text: "This player was deleted. The Owner can restore them from Deleted.",
		note: "Error toast when adding a player who was deleted. 'Deleted' is the dashboard page's name: use its name in your language (dashboard.section.deleted)."
	},
	"errors.player.links_changed": {
		text: "Your links were changed somewhere else. Reload the page to see them, then edit again.",
		note: "Error toast when a player saves their links but they were changed in another tab or by staff meanwhile."
	},
	"errors.skin.bad_sources": {
		text: "A skin needs 1 to 10 download links",
		note: "Error toast when a skin is saved with no download link or more than 10."
	},
	"errors.skin.not_found": {
		text: "Skin not found",
		note: "Error toast when the skin being changed no longer exists."
	},
	"errors.skin.not_used": {
		text: "This player doesn't use that skin",
		note: "Error toast when changing a skin on a profile that no longer lists it."
	},
	"errors.skin.list_changed": {
		text: "Your skins changed since the page loaded. Reload and try again",
		note: "Error toast when reordering skins after the list changed in another tab."
	},
	"errors.user.not_found": {
		text: "User not found",
		note: "Error toast when the signed-in account no longer exists."
	},

	// --- osu! and files ---
	"errors.osu.no_user": {
		text: "No osu! user with ID {id}",
		note: "Error toast when adding a player whose osu! ID doesn't exist; {id} is the number typed."
	},
	"errors.osu.no_page": {
		text: "Your osu! profile has no userpage to import",
		note: "Error toast when importing the osu! userpage into the description, and the player has none."
	},
	"errors.osu.unreachable": {
		text: "Couldn't reach osu!, try again in a moment",
		note: "Error toast when the osu! website didn't answer."
	},
	"errors.drive.outside_skins": {
		text: "That file isn't in the skins folder",
		note: "Error toast when a .osk upload to publish isn't inside the skins folder on Google Drive. Rarely seen."
	},
	"errors.drive.not_configured": {
		text: "Google Drive isn't configured",
		note: "Server misconfiguration: skin uploads to Google Drive aren't set up. Rarely seen."
	},

	// --- Devices ---
	"errors.device.not_found": {
		text: "Device not found",
		note: "Error toast when the device being changed or linked no longer exists."
	},
	"errors.device.gone": {
		text: "That device no longer exists",
		note: "Error toast when saving a Setup card linked to a device that was deleted meanwhile."
	},
	"errors.device.not_tablet": {
		text: "That device isn't a tablet",
		note: "Error toast when a device of another type is linked to the tablet card."
	},
	"errors.device.not_keyboard": {
		text: "That device isn't a keyboard",
		note: "Error toast when a device of another type is linked to the keyboard card."
	},
	"errors.device.not_mouse": {
		text: "That device isn't a mouse",
		note: "Error toast when a device of another type is linked to the mouse card."
	},
	"errors.device.not_monitor": {
		text: "That device isn't a monitor",
		note: "Error toast when a device of another type is linked to the monitor card."
	},
	"errors.device.name_required": {
		text: "Name is required",
		note: "Error toast when saving a device in the catalog without a name."
	},
	"errors.device.width_positive": {
		text: "Width must be a positive number",
		note: "Error toast when a tablet's width in the device catalog is zero or less."
	},
	"errors.device.height_positive": {
		text: "Height must be a positive number",
		note: "Error toast when a tablet's height in the device catalog is zero or less."
	},
	"errors.device.color_name_required": {
		text: "Every color needs a name",
		note: "Error toast when saving a mouse or keyboard in the catalog with a color left unnamed."
	},
	"errors.device.color_name_long": {
		text: "Color names can be at most {max} characters",
		note: "Error toast when a device color's name is too long; {max} is the limit."
	},
	"errors.device.duplicate_color": {
		text: 'There\'s already a color called "{name}"',
		note: "Error toast when two colors of one device in the catalog have the same name."
	},
	"errors.device.too_many_colors": {
		text: "A device can have at most {max} colors",
		note: "Error toast when a device in the catalog gets more colors than allowed."
	},
	"errors.device.imported_type": {
		text: "Imported tablets stay tablets",
		note: "Error toast when changing the type of a tablet that came from the OpenTabletDriver import."
	},
	"errors.device.imported_delete": {
		text: "Imported tablets can't be deleted; the next sync would bring them back",
		note: "Error toast when deleting a tablet that came from the OpenTabletDriver import."
	},
	"errors.device.duplicate_tablet": {
		text: 'A tablet named "{name}" already exists',
		note: "Error toast when saving a tablet with the name of another one; {name} is that device's name."
	},
	"errors.device.duplicate_keyboard": {
		text: 'A keyboard named "{name}" already exists',
		note: "Error toast when saving a keyboard with the name of another one; {name} is that device's name."
	},
	"errors.device.duplicate_mouse": {
		text: 'A mouse named "{name}" already exists',
		note: "Error toast when saving a mouse with the name of another one; {name} is that device's name."
	},
	"errors.device.duplicate_monitor": {
		text: 'A monitor named "{name}" already exists',
		note: "Error toast when saving a monitor with the name of another one; {name} is that device's name."
	},
	"errors.device.model_empty": {
		text: "The model is empty",
		note: "Error toast when ignoring a typed model name that is blank (dashboard requests)."
	},

	// --- Sessions ---
	"errors.session.not_found": {
		text: "That session already ended",
		note: "Error toast when logging out a session in Settings that no longer exists."
	},

	// --- Inbox ---
	"errors.inbox.not_found": {
		text: "This message is gone.",
		note: "Error toast when removing an inbox message that was already removed."
	},

	// --- Deleted page ---
	"errors.deleted.not_deleted": {
		text: "That isn't deleted",
		note: "Error toast on the Deleted page when restoring or purging something that was already restored."
	},

	// --- Reports ---
	"errors.report.not_found": {
		text: "Report not found",
		note: "Error toast when handling a report that no longer exists."
	},
	"errors.report.handled": {
		text: "That report was already handled",
		note: "Error toast when resolving or dismissing a report someone else handled first."
	},
	"errors.report.target_gone": {
		text: "That isn't on the site anymore",
		note: "Error toast when reporting a player, skin or device that was deleted meanwhile."
	},
	"errors.report.self": {
		text: "You can't report your own page",
		note: "Error toast when a player tries to report their own profile."
	},
	"errors.report.duplicate": {
		text: "You already reported this",
		note: "Error toast when the player already has an open report on the same player, skin or device."
	},
	"errors.report.too_many": {
		text: "You have 5 open reports. Wait for them to be handled first",
		note: "Error toast when the player already has the most open reports allowed (5)."
	},
	"errors.report.about_you": {
		text: "Someone else on the team has to handle this report",
		note: "Error toast when a staff member tries to resolve or dismiss a report about their own page."
	},
	"errors.report.reason": {
		text: "That reason doesn't fit what you're reporting",
		note: "Error toast when the picked reason isn't offered for this kind of target (e.g. broken download on a player)."
	},

	// --- Roadmap ---
	"errors.roadmap.not_empty": {
		text: "The roadmap already has cards",
		note: "Roadmap import from the terminal refused because the board isn't empty. Rarely seen."
	},
	"errors.roadmap.card_not_found": {
		text: "Card not found",
		note: "Error toast on the dashboard Roadmap when the card being changed no longer exists."
	},
	"errors.roadmap.title_required": {
		text: "Title is required",
		note: "Error toast on the dashboard Roadmap when saving a card without a title."
	},
	"errors.roadmap.too_deep": {
		text: "That would nest the card too deep",
		note: "Error toast on the dashboard Roadmap when a card is dropped inside a group nested too deep."
	},
	"errors.roadmap.bad_icon": {
		text: "Icon must be a Lucide icon name",
		note: "Error toast on the dashboard Roadmap when a card's icon isn't known. Lucide is the icon set's name."
	},
	"errors.roadmap.needs_itself": {
		text: "A card can't need itself",
		note: "Error toast on the dashboard Roadmap when a card lists itself under Needs."
	},
	"errors.roadmap.cant_group": {
		text: "Those cards can't be grouped that way",
		note: "Error toast on the dashboard Roadmap when grouping cards would break the board's nesting."
	},

	// --- Translations page ---
	"errors.translation_empty": {
		text: "A translation can't be empty",
		note: "Error toast on the dashboard's Translations page when a line is saved blank."
	},
	"errors.translation_placeholders": {
		text: "Keep the same {braces} words as the English line",
		note: "Error toast on the Translations page when a fix adds, drops or renames a {placeholder}. The {braces} here are literal text, not a placeholder to fill: keep them as written."
	},
	"errors.translation_unknown_key": {
		text: "That line no longer exists",
		note: "Error toast on the Translations page when saving a line the site doesn't use anymore."
	},
	"errors.translation_publish_unavailable": {
		text: "You can only publish from the live site",
		note: "Error toast on the Translations page when Publish is used where it isn't set up, like a dev copy of the site."
	},
	"errors.translation_publish_failed": {
		text: "GitHub didn't take the fixes. Nothing was lost, so try again in a bit.",
		note: "Error toast on the Translations page when opening the pull request fails."
	},
	"errors.translation_no_version": {
		text: "That version is no longer in the history",
		note: "Error toast on the Translations page when restoring an old version that was dropped meanwhile."
	},

	// --- Request validation (the 400 names the bad field, as the API spells it) ---
	"errors.bad_json": {
		text: "Request body must be valid JSON",
		note: "Error toast when the site sent the server something unreadable. Rarely seen."
	},
	"errors.invalid_field": {
		text: "{field} {problem}",
		note: "Error toast for a bad form value: {field} is the field's technical name (e.g. download_url), {problem} one of the 'errors.field.*' phrases."
	},
	"errors.field.required": {
		text: "is required",
		note: "Follows a field's name: the field is empty."
	},
	"errors.field.empty": {
		text: "can't be empty",
		note: "Follows a field's name: the field is empty."
	},
	"errors.field.url": {
		text: "must be a valid URL",
		note: "Follows a field's name: the value isn't a web address."
	},
	"errors.field.osu_id": {
		text: "must be a valid osu! ID",
		note: "Follows a field's name: the value isn't an osu! user number."
	},
	"errors.field.between": {
		text: "must be between {min} and {max}",
		note: "Follows a field's name: the number is out of range."
	},
	"errors.field.whole_number": {
		text: "must be a whole number",
		note: "Follows a field's name: the number has decimals."
	},
	"errors.field.number": {
		text: "must be a number",
		note: "Follows a field's name: the value isn't a number."
	},
	"errors.field.positive": {
		text: "must be a positive number",
		note: "Follows a field's name: the number is zero or less."
	},
	"errors.field.string": {
		text: "must be text",
		note: "Follows a field's name: the value isn't text."
	},
	"errors.field.list": {
		text: "must be a list",
		note: "Follows a field's name: the value isn't a list."
	},
	"errors.field.max_chars": {
		text: "must be at most {max} characters",
		note: "Follows a field's name: the text is too long."
	},
	"errors.field.max_items": {
		text: "must have at most {max} items",
		note: "Follows a field's name: the list is too long (keys, filters, drives…)."
	},
	"errors.field.max_mb": {
		text: "must be at most {max} MB",
		note: "Follows a field's name: the file is too big."
	},
	"errors.field.bytes": {
		text: "must be a size in bytes",
		note: "Follows a field's name: the file size isn't a whole number."
	},
	"errors.field.one_of": {
		text: "must be one of: {options}",
		note: "Follows a field's name: the value isn't one of the allowed ones; {options} lists them as the API spells them."
	},
	"errors.field.known_badge": {
		text: "must be a known badge",
		note: "Follows a field's name: the badge doesn't exist."
	},
	"errors.field.known_reason": {
		text: "must be a known reason",
		note: "Follows a field's name: the report reason doesn't exist."
	},
	"errors.field.badge_twice": {
		text: "has the same badge twice",
		note: "Follows a field's name: a player was given the same badge twice."
	},
	"errors.field.skin_twice": {
		text: "must not contain the same skin twice",
		note: "Follows a field's name: a player's skin list has a skin twice."
	},
	"errors.field.tabs_once": {
		text: "must list each tab exactly once",
		note: "Follows a field's name: the profile tab order is missing a tab or has one twice."
	},

	// --- Report dialog (staff's "…" menu on a profile or skin) ---
	"errors.report_form.menu": {
		text: "More options for {name}",
		note: "Screen-reader label of the '…' button on a profile banner, a skin preview or a setup device card (Report, plus staff's items); {name} is the player, skin or device."
	},
	"errors.report_form.open": {
		text: "Report",
		note: "Item in the staff '…' menu that opens the report dialog."
	},
	"errors.report_form.dashboard": {
		text: "View on dashboard",
		note: "Item in the staff '…' menu that opens this player or skin in the dashboard editor."
	},
	"errors.report_form.title": {
		text: "Report {name}",
		note: "Title of the report dialog; {name} is the player or skin being reported."
	},
	"errors.report_form.description": {
		text: "An admin will look at it and decide what to do.",
		note: "Under the report dialog's title."
	},
	"errors.report_form.reason": {
		text: "Reason",
		note: "Label of the report dialog's reason menu."
	},
	"errors.report_form.pick_reason": {
		text: "Pick a reason",
		note: "The report dialog's reason menu before a reason is picked."
	},
	"errors.report_form.note": {
		text: "Note (optional)",
		note: "Label of the report dialog's text box."
	},
	"errors.report_form.note_placeholder": {
		text: "What's wrong, so the admin doesn't have to guess",
		note: "Placeholder in the report dialog's text box."
	},
	"errors.report_form.send": {
		text: "Send report",
		note: "The report dialog's submit button."
	},
	"errors.report_form.sent": {
		text: "Report sent",
		note: "Toast after a report was sent."
	},
	"errors.report_reason.wrong_info": {
		text: "Wrong information",
		note: "A report reason (report dialog and the dashboard's reports list)."
	},
	"errors.report_reason.inappropriate": {
		text: "Inappropriate",
		note: "A report reason (report dialog and the dashboard's reports list)."
	},
	"errors.report_reason.broken_download": {
		text: "Broken download",
		note: "A report reason (report dialog and the dashboard's reports list)."
	},
	"errors.report_reason.duplicate": {
		text: "Duplicate",
		note: "A report reason (report dialog and the dashboard's reports list)."
	},
	"errors.report_reason.other": {
		text: "Something else",
		note: "A report reason (report dialog and the dashboard's reports list)."
	}
} as const satisfies Record<string, Entry>;
