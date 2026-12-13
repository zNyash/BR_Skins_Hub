import type { Entry } from "../../core";

// The staff dashboard (/dashboard). Player, skin, device and roadmap card names are data, never keys.
export default {
	// --- Shell: header, rail, bottom tabs, sections ---
	"dashboard.title": {
		text: "Dashboard",
		note: "Name of the staff area: the header, the browser tab ('Players · Dashboard') and the nav's screen-reader name."
	},
	"dashboard.back_to_website": {
		text: "Back to website",
		note: "Button at the top left of the dashboard that goes back to the public site."
	},
	"dashboard.back_to_site": {
		text: "Back to site",
		note: "Last row of the dashboard's side rail, goes back to the public site."
	},
	"dashboard.rail.pin": {
		text: "Pin sidebar",
		note: "Rail button that keeps the dashboard's side rail open (Ctrl+B)."
	},
	"dashboard.rail.unpin": {
		text: "Unpin sidebar",
		note: "Rail button that lets the pinned side rail fold back to icons."
	},
	"dashboard.rail.resize": {
		text: "Resize sidebar",
		note: "Screen-reader name of the drag handle on the pinned side rail's edge."
	},
	"dashboard.section.home": { text: "Home", note: "Dashboard section: the start page." },
	"dashboard.section.players": { text: "Players", note: "Dashboard section: the player editor." },
	"dashboard.section.skins": { text: "Skins", note: "Dashboard section: the skin editor." },
	"dashboard.section.devices": {
		text: "Devices",
		note: "Dashboard section: the catalog of tablets, keyboards, mice and monitors."
	},
	"dashboard.section.roadmap": {
		text: "Roadmap",
		note: "Dashboard section: the board of the project's ideas and features."
	},
	"dashboard.section.translations": {
		text: "Translations",
		note: "Dashboard section: where translators fix the site's Portuguese."
	},
	"dashboard.section.theme": {
		text: "Theme",
		note: "Dashboard section: the Owner's color and motion theme generator."
	},
	"dashboard.section.team": {
		text: "Team",
		note: "Dashboard section: the Owner gives people the Admin or Moderator role."
	},
	"dashboard.section.deleted": {
		text: "Deleted",
		note: "Dashboard section: deleted players, skins and devices, which the Owner can restore. Also named in the 'this player was deleted' error."
	},
	"dashboard.no_access.title": {
		text: "You don't have access",
		note: "Shown when someone opens a dashboard section their role can't use."
	},
	"dashboard.no_access.text": {
		text: "Your role can't use this part of the dashboard. Ask the Owner if you need it.",
		note: "Under 'You don't have access'."
	},
	"dashboard.catalog_failed": {
		text: "Couldn't load the device catalog",
		note: "Error page when the dashboard couldn't load the device list."
	},

	// --- Shared words ---
	"dashboard.new": {
		text: "New",
		note: "Button that creates a new player, skin or device, at the top of each list."
	},
	"dashboard.delete": { text: "Delete", note: "Button that deletes something." },
	"dashboard.delete_menu": {
		text: "Delete…",
		note: "Editor's ⋯ menu item that opens the delete confirmation."
	},
	"dashboard.remove": { text: "Remove", note: "Button that takes something off a list." },
	"dashboard.create": {
		text: "Create",
		note: "Submit button of the 'New player/skin/device' dialogs."
	},
	"dashboard.creating": {
		text: "Creating",
		note: "The Create button while it works, followed by a spinner."
	},
	"dashboard.name": { text: "Name", note: "Label of a name field." },
	"dashboard.type": {
		text: "Type",
		note: "Label of a device's type field (tablet, keyboard, mouse, monitor)."
	},
	"dashboard.author": {
		text: "Author",
		note: "Label of a skin's author field: who made the skin."
	},
	"dashboard.unknown": {
		text: "Unknown",
		note: "Stands in for a missing skin author or device model."
	},
	"dashboard.not_uploaded": {
		text: "not uploaded",
		note: "Badge on an image picked but not uploaded yet (it uploads on save)."
	},
	"dashboard.more_actions": {
		text: "More actions",
		note: "Screen-reader name of the ⋯ button in an editor's header."
	},
	"dashboard.editor": {
		text: "Editor",
		note: "Screen-reader name of the editor sheet that slides up on phones."
	},
	"dashboard.editor_tabs": {
		text: "Editor tabs",
		note: "Screen-reader name of the tab bar in the player editor."
	},
	"dashboard.resize_editor": {
		text: "Resize editor",
		note: "Screen-reader name of the drag handle between a list and its editor."
	},
	"dashboard.setups.one": {
		text: "{count} setup",
		note: "Count of setup cards (one player's tablet, keyboard… entry), singular."
	},
	"dashboard.setups.other": { text: "{count} setups", note: "Count of setup cards, plural." },
	"dashboard.players_count.one": { text: "{count} player", note: "Count of players, singular." },
	"dashboard.players_count.other": { text: "{count} players", note: "Count of players, plural." },
	"dashboard.images_count.one": {
		text: "{count} image",
		note: "Count of a skin's images, singular."
	},
	"dashboard.images_count.other": {
		text: "{count} images",
		note: "Count of a skin's images, plural."
	},
	"dashboard.never": {
		text: "Never",
		note: "Shown where a date would be when it never happened (a player never synced from osu!)."
	},

	// --- Uploads and saving (status line over a progress bar, followed by '…') ---
	"dashboard.upload.starting": {
		text: "Starting upload",
		note: "Status while a .osk upload to Google Drive starts."
	},
	"dashboard.upload.drive": {
		text: "Uploading to Google Drive",
		note: "Status while a .osk uploads to Google Drive, with a percentage."
	},
	"dashboard.upload.getting_link": {
		text: "Getting the download link",
		note: "Status after a .osk upload, while the site asks Google Drive for its link."
	},
	"dashboard.upload.drive_failed": {
		text: "Upload to Google Drive failed",
		note: "Error toast when a .osk upload to Google Drive failed."
	},
	"dashboard.upload.unzipping": {
		text: "Unzipping .osk",
		note: "Status while a .osk is opened before optimizing."
	},
	"dashboard.upload.making_sd": {
		text: "Making SD versions ({done}/{total})",
		note: "Status while missing low-resolution (SD) skin images are made; {done} of {total} images."
	},
	"dashboard.upload.compressing": {
		text: "Compressing images ({done}/{total})",
		note: "Status while a .osk's images are compressed; {done} of {total} images."
	},
	"dashboard.upload.packaging": {
		text: "Packaging skin",
		note: "Status while the optimized .osk is zipped again."
	},
	"dashboard.upload.images": {
		text: "Uploading images",
		note: "Status while a skin's new images upload, with a percentage."
	},
	"dashboard.upload.image": {
		text: "Uploading image",
		note: "Status while a device's new image uploads, with a percentage."
	},
	"dashboard.upload.images_failed": {
		text: "Image upload failed",
		note: "Error toast when uploading images failed."
	},
	"dashboard.save_failed": {
		text: "Couldn't save your changes",
		note: "Error toast when saving a dashboard editor failed without a reason from the server."
	},

	// --- .osk drop zone ---
	"dashboard.osk.drop": {
		text: "Drop a .osk here, or click to choose it",
		note: "Drop zone in the New skin dialog."
	},
	"dashboard.osk.replace": {
		text: "Drop a .osk to replace the file, or click to choose it",
		note: "Drop zone in the skin editor, for a skin that already has a download."
	},
	"dashboard.osk.not_osk": {
		text: "That isn't a .osk file.",
		note: "Error toast when the dropped file isn't a .osk."
	},
	"dashboard.osk.too_big": {
		text: "That .osk is over 300 MB.",
		note: "Error toast when the dropped .osk is too big."
	},
	"dashboard.osk.megabytes": {
		text: "{size} MB",
		note: "A file's size in megabytes, e.g. '41.2 MB'."
	},
	"dashboard.osk.remove": {
		text: "Remove file",
		note: "Screen-reader name of the × next to a picked .osk."
	},
	"dashboard.osk.optimize": {
		text: "Optimize before upload",
		note: "Switch under a picked .osk."
	},
	"dashboard.osk.optimize_hint": {
		text: "Lossless image compression and missing SD images",
		note: "What 'Optimize before upload' does."
	},

	// --- Tag field ---
	"dashboard.tags.label": { text: "Tags", note: "Label of the tags field of a player or skin." },
	"dashboard.tags.hint": {
		text: "(search only, not shown publicly)",
		note: "Next to the Tags label: tags only help search."
	},
	"dashboard.tags.placeholder": {
		text: "Type a tag and press Enter",
		note: "Placeholder of the tags field."
	},
	"dashboard.tags.remove": {
		text: "Remove {tag}",
		note: "Screen-reader name of the × on a tag (or a previous username)."
	},

	// --- Home ---
	"dashboard.home.new_player": { text: "New player", note: "Big button on the dashboard's Home." },
	"dashboard.home.new_skin": { text: "New skin", note: "Big button on the dashboard's Home." },
	"dashboard.home.recent": {
		text: "Recently edited",
		note: "Home card listing the last players and skins edited."
	},
	"dashboard.home.recent_empty": {
		text: "Nothing edited yet",
		note: "The 'Recently edited' card when nothing was edited."
	},
	"dashboard.home.kind_player": {
		text: "Player",
		note: "In 'Recently edited', marks a row as a player, followed by when."
	},
	"dashboard.home.kind_skin": {
		text: "Skin",
		note: "In 'Recently edited', marks a row as a skin, followed by when."
	},
	"dashboard.home.to_link": {
		text: "Setups to link",
		note: "Home card: devices players typed in their setup that aren't linked to the device catalog yet."
	},
	"dashboard.home.groups.one": {
		text: "{count} group",
		note: "Count of typed device names in 'Setups to link', singular."
	},
	"dashboard.home.groups.other": {
		text: "{count} groups",
		note: "Count of typed device names in 'Setups to link', plural."
	},
	"dashboard.home.ignored_count.one": {
		text: "{count} ignored",
		note: "Button in 'Setups to link' that shows the ignored groups, singular."
	},
	"dashboard.home.ignored_count.other": {
		text: "{count} ignored",
		note: "Button in 'Setups to link' that shows the ignored groups, plural."
	},
	"dashboard.home.nothing_to_link": {
		text: "Nothing left to link.",
		note: "'Setups to link' when every typed device is linked or ignored."
	},
	"dashboard.home.caption.ignored_forever": {
		text: "{setups} · ignored forever",
		note: "Under a group in 'Setups to link'; {setups} is e.g. '3 setups'."
	},
	"dashboard.home.caption.ignored": {
		text: "{setups} · ignored until the player saves it again",
		note: "Under an ignored group in 'Setups to link'; {setups} is e.g. '3 setups'."
	},
	"dashboard.home.caption.kept": {
		text: "{setups} · the player removed the link, kept as typed",
		note: "Under a group whose players unlinked the catalog device on purpose."
	},
	"dashboard.home.caption.not_in_catalog": {
		text: "{setups} · not in the catalog",
		note: "Under a group with no close device in the catalog."
	},
	"dashboard.home.caption.typed_as": {
		text: "{setups} · typed as {variants}",
		note: "Under a group: how players spelled it, e.g. '“wooting 60he”, “Wooting 60HE+”'."
	},
	"dashboard.home.closest": {
		text: "Closest:",
		note: "Before the catalog device closest to what players typed."
	},
	"dashboard.home.create_device": {
		text: "Create device",
		note: "Button that adds the typed device to the catalog."
	},
	"dashboard.home.choose": {
		text: "Choose…",
		note: "Button that opens the catalog to link the typed device to one."
	},
	"dashboard.home.more_for": {
		text: "More actions for {name}",
		note: "Screen-reader name of the ⋯ button of a group; {name} is the typed device."
	},
	"dashboard.home.ignore": {
		text: "Ignore",
		note: "Hides a group until one of its players saves the card again."
	},
	"dashboard.home.ignore_forever": {
		text: "Ignore forever",
		note: "Hides every card typed this way, for good."
	},
	"dashboard.home.unignore": { text: "Unignore", note: "Puts an ignored group back in the list." },
	"dashboard.home.ignored_toast": {
		text: "Ignored {name}",
		note: "Toast after ignoring a group; {name} is the typed device."
	},
	"dashboard.home.ignored_forever_toast": {
		text: "Ignored {name} forever",
		note: "Toast after ignoring a group forever."
	},
	"dashboard.home.unignored_toast": {
		text: "{name} is back in the list",
		note: "Toast after unignoring a group."
	},
	"dashboard.home.attention": {
		text: "Needs attention",
		note: "Home card counting players and skins missing something."
	},
	"dashboard.home.all_good": {
		text: "All good",
		note: "'Needs attention' when nothing is missing."
	},
	"dashboard.home.attention.no_skins": {
		text: "Players with no skins",
		note: "Row in 'Needs attention', followed by a count."
	},
	"dashboard.home.attention.no_setup": {
		text: "Players with no setup",
		note: "Row in 'Needs attention', followed by a count."
	},
	"dashboard.home.attention.not_synced": {
		text: "Not synced with osu! in 30 days",
		note: "Row in 'Needs attention': players whose name and cover weren't refreshed from osu! lately."
	},
	"dashboard.home.attention.no_players": {
		text: "Skins with no players",
		note: "Row in 'Needs attention', followed by a count."
	},
	"dashboard.home.attention.no_images": {
		text: "Skins with no images",
		note: "Row in 'Needs attention', followed by a count."
	},

	// --- Reports (Home) ---
	"dashboard.reports.title": {
		text: "Reports",
		note: "Home card listing open reports, for Admins and the Owner."
	},
	"dashboard.reports.mine": {
		text: "Your reports",
		note: "Home card listing the reports a Moderator filed."
	},
	"dashboard.reports.none_open": { text: "No open reports", note: "The Reports card when empty." },
	"dashboard.reports.none_mine": {
		text: "You haven't reported anything",
		note: "The 'Your reports' card when empty."
	},
	"dashboard.reports.deleted_player": {
		text: "Deleted player",
		note: "Stands in for a reported player that was deleted since."
	},
	"dashboard.reports.deleted_skin": {
		text: "Deleted skin",
		note: "Stands in for a reported skin that was deleted since."
	},
	"dashboard.reports.status.open": {
		text: "Waiting",
		note: "On one of your reports: nobody looked at it yet."
	},
	"dashboard.reports.status.resolved": {
		text: "Resolved",
		note: "On one of your reports: an admin fixed it."
	},
	"dashboard.reports.status.dismissed": {
		text: "Dismissed",
		note: "On one of your reports: an admin decided nothing needed fixing. Also the toast after dismissing one."
	},
	"dashboard.reports.resolve": {
		text: "Resolve",
		note: "Button on a report: it was right and was fixed."
	},
	"dashboard.reports.dismiss": {
		text: "Dismiss",
		note: "Button on a report: nothing to fix."
	},
	"dashboard.reports.resolved_toast": {
		text: "Marked as resolved",
		note: "Toast after resolving a report."
	},

	// --- Dialogs: assign players / skins ---
	"dashboard.assign.players": {
		text: "Assign players",
		note: "Button in the skin editor that opens the player picker; also its submit button with nothing picked."
	},
	"dashboard.assign.players_title": {
		text: "Assign players to {name}",
		note: "Title of the player picker; {name} is the skin."
	},
	"dashboard.assign.players_title_unnamed": {
		text: "Assign players to this skin",
		note: "Title of the player picker while the skin has no name."
	},
	"dashboard.assign.search_players": {
		text: "Search players...",
		note: "Search box of the player picker."
	},
	"dashboard.assign.players_n.one": {
		text: "Assign {count} player",
		note: "Submit button of the player picker, singular."
	},
	"dashboard.assign.players_n.other": {
		text: "Assign {count} players",
		note: "Submit button of the player picker, plural."
	},
	"dashboard.assign.no_players": {
		text: "No players match.",
		note: "The player picker when the search finds nobody."
	},
	"dashboard.assign.skins": {
		text: "Assign skins",
		note: "Button in the player editor that opens the skin picker; also its submit button with nothing picked."
	},
	"dashboard.assign.skins_title": {
		text: "Assign skins to {name}",
		note: "Title of the skin picker; {name} is the player."
	},
	"dashboard.assign.skins_title_unnamed": {
		text: "Assign skins to this player",
		note: "Title of the skin picker while the player has no name."
	},
	"dashboard.assign.search_skins": {
		text: "Search skins by name...",
		note: "Search box of the skin picker."
	},
	"dashboard.assign.skins_n.one": {
		text: "Assign {count} skin",
		note: "Submit button of the skin picker, singular."
	},
	"dashboard.assign.skins_n.other": {
		text: "Assign {count} skins",
		note: "Submit button of the skin picker, plural."
	},
	"dashboard.assign.no_skins": {
		text: "No skins match.",
		note: "The skin picker when the search finds nothing."
	},
	"dashboard.assign.unused": {
		text: "Unassigned to anyone",
		note: "Filter chip in the skin picker: skins no player uses."
	},
	"dashboard.assign.hide_assigned": {
		text: "Hide assigned",
		note: "Filter chip in the pickers: hides what's already assigned."
	},
	"dashboard.assign.assigned": {
		text: "Assigned",
		note: "Badge on a picker tile already assigned."
	},
	"dashboard.assign.selected.one": {
		text: "{count} selected",
		note: "Footer of the pickers: how many tiles are picked, singular."
	},
	"dashboard.assign.selected.other": {
		text: "{count} selected",
		note: "Footer of the pickers: how many tiles are picked, plural."
	},
	"dashboard.assign.clear": {
		text: "clear",
		note: "Link after '3 selected' that unpicks them all."
	},
	"dashboard.assign.osu_id": {
		text: "osu! ID",
		note: "Tooltip row: a player's osu! account number."
	},
	"dashboard.assign.added": { text: "Added", note: "Tooltip row: when the player was added." },
	"dashboard.assign.synced": {
		text: "Synced",
		note: "Tooltip row: when the player's name and cover were last refreshed from osu!."
	},
	"dashboard.assign.players_row": {
		text: "Players",
		note: "Tooltip row: how many players use a skin."
	},
	"dashboard.assign.uploaded": { text: "Uploaded", note: "Tooltip row: when the skin was added." },
	"dashboard.assign.updated": {
		text: "Updated",
		note: "Tooltip row: when the skin was last edited."
	},

	// --- Dialogs: delete ---
	"dashboard.delete_dialog.title.player": {
		text: "Delete player",
		note: "Title of the confirmation before deleting a player."
	},
	"dashboard.delete_dialog.title.skin": {
		text: "Delete skin",
		note: "Title of the confirmation before deleting a skin."
	},
	"dashboard.delete_dialog.title.device": {
		text: "Delete device",
		note: "Title of the confirmation before deleting a device."
	},
	"dashboard.delete_dialog.text.player": {
		text: "Type {name} to delete this player. This can't be undone.",
		note: "In the delete confirmation; {name} is the player's name, shown in bold."
	},
	"dashboard.delete_dialog.text.skin": {
		text: "Type {name} to delete this skin. This can't be undone.",
		note: "In the delete confirmation; {name} is the skin's name, shown in bold."
	},
	"dashboard.delete_dialog.text.device": {
		text: "Type {name} to delete this device. This can't be undone.",
		note: "In the delete confirmation; {name} is the device's name, shown in bold."
	},
	"dashboard.delete_dialog.confirm_name": {
		text: "Name to confirm",
		note: "Screen-reader name of the field where you type the name to delete."
	},
	"dashboard.delete_dialog.deleting": {
		text: "Deleting",
		note: "The Delete button while it works, followed by a spinner."
	},

	// --- Dialogs: new player / skin / device, link device ---
	"dashboard.new_player.title": { text: "New player", note: "Title of the New player dialog." },
	"dashboard.new_player.text": {
		text: "Paste an osu! ID or profile link. Name, cover and previous usernames are fetched from osu!.",
		note: "Under the New player dialog's title."
	},
	"dashboard.new_player.label": {
		text: "osu! ID or profile link",
		note: "Label of the New player dialog's field."
	},
	"dashboard.new_player.placeholder": {
		text: "7562902 or osu.ppy.sh/users/7562902",
		note: "Placeholder: an example osu! ID or profile link. Translate only 'or'."
	},
	"dashboard.new_player.invalid": {
		text: "That doesn't look like an osu! ID or profile link.",
		note: "Under the field when what's typed isn't an osu! ID or link."
	},
	"dashboard.new_player.fetching": {
		text: "Fetching from osu!",
		note: "The Create button while the player's data comes from osu!."
	},
	"dashboard.new_player.created": {
		text: "{name} created",
		note: "Toast after adding a player; {name} is their osu! name."
	},
	"dashboard.new_player.exists": {
		text: "{name} already exists, opened their editor",
		note: "Toast when the player was already on the site."
	},
	"dashboard.new_skin.title": { text: "New skin", note: "Title of the New skin dialog." },
	"dashboard.new_skin.text": {
		text: "Images, tags and players can be added in the editor right after.",
		note: "Under the New skin dialog's title."
	},
	"dashboard.new_skin.optional": {
		text: "(optional)",
		note: "After a field label that can be left empty."
	},
	"dashboard.new_skin.uploads_on_create": {
		text: "Uploads to Google Drive on create.",
		note: "New skin dialog, after picking a .osk."
	},
	"dashboard.new_skin.url": {
		text: "Download URL",
		note: "Label of the skin's download link field in the New skin dialog."
	},
	"dashboard.new_skin.invalid_url": {
		text: "That doesn't look like a valid URL.",
		note: "Under the download URL field when it isn't a link."
	},
	"dashboard.new_skin.created": { text: "Skin created", note: "Toast after adding a skin." },
	"dashboard.new_device.title": { text: "New device", note: "Title of the New device dialog." },
	"dashboard.new_device.text": {
		text: "Size and image can be added in the editor right after.",
		note: "Under the New device dialog's title."
	},
	"dashboard.new_device.created": { text: "Device created", note: "Toast after adding a device." },
	"dashboard.link.title": {
		text: "Link {name}",
		note: "Title of the dialog that links a typed device to a catalog device; {name} is what players typed."
	},
	"dashboard.link.linked": {
		text: "Linked {setups} to {device}",
		note: "Toast after linking; {setups} is e.g. '3 setups', {device} a catalog device."
	},

	// --- Player list (also the 'is:' search filter's values) ---
	"dashboard.filter.needs_attention": {
		text: "Needs attention",
		note: "Search help: what the 'is:' filter does (is:no-skins…)."
	},
	"dashboard.filter.used_by": {
		text: "Used by this player",
		note: "Search help: what the 'player:' filter does in the skin list."
	},
	"dashboard.filter.no_skins": {
		text: "No skins",
		note: "Filter chip over the player list (is:no-skins)."
	},
	"dashboard.filter.no_setup": {
		text: "No setup",
		note: "Filter chip over the player list (is:no-setup)."
	},
	"dashboard.filter.not_synced": {
		text: "Not synced",
		note: "Filter chip over the player list (is:not-synced): not refreshed from osu! in 30 days."
	},
	"dashboard.filter.no_players": {
		text: "No players",
		note: "Filter chip over the skin list (is:no-players)."
	},
	"dashboard.filter.no_images": {
		text: "No images",
		note: "Filter chip over the skin list (is:no-images)."
	},

	// --- Devices: OpenTabletDriver sync ---
	"dashboard.devices.sync.never": {
		text: "Never synced with OpenTabletDriver",
		note: "Under the Devices title: the tablet list was never imported from OpenTabletDriver."
	},
	"dashboard.devices.sync.failed": {
		text: "Last sync failed: {error}",
		note: "Under the Devices title, in red; {error} is the technical reason (often in English)."
	},
	"dashboard.devices.sync.unknown_error": {
		text: "unknown error",
		note: "Stands in for {error} in 'Last sync failed' when there's no reason."
	},
	"dashboard.devices.sync.done": {
		text: "Synced with OpenTabletDriver {ago} · {added} added, {updated} updated",
		note: "Under the Devices title and as a toast; {ago} is e.g. '3 days ago', {added}/{updated} tablet counts."
	},
	"dashboard.devices.sync.done_skipped": {
		text: "Synced with OpenTabletDriver {ago} · {added} added, {updated} updated · {skipped} skipped",
		note: "Like the line before, plus how many tablet files couldn't be read (hover lists them)."
	}
} as const satisfies Record<string, Entry>;
