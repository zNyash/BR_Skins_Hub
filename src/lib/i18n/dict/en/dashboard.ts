import type { Entry } from "../../core";

// The staff dashboard (/dashboard). Player, skin, device and roadmap card names are data, never keys.
export default {
	// --- Shell: header, rail, bottom tabs, sections ---
	"dashboard.title": {
		text: "Dashboard",
		note: "Name of the staff area: the header, the browser tab ('Players · Dashboard') and the nav's screen-reader name."
	},
	"dashboard.back_to_site": {
		text: "Back to site",
		note: "Last row of the dashboard's side rail, goes back to the public site."
	},
	"dashboard.rail.resize": {
		text: "Resize sidebar",
		note: "Screen-reader name of the drag handle on the pinned side rail's edge."
	},
	"dashboard.rail.collapse": {
		text: "Collapse sidebar",
		note: "Button at the top of the dashboard sidebar that shrinks it to icons (also Ctrl+B)."
	},
	"dashboard.rail.expand": {
		text: "Expand sidebar",
		note: "Same button when the sidebar is collapsed: keeps it open again."
	},
	"dashboard.you": {
		text: "You",
		note: "Last tab of the dashboard's phone bar, showing the user's avatar; opens a drawer with their profile and every dashboard page."
	},
	"dashboard.profile_menu": {
		text: "Account menu",
		note: "Screen-reader name of the profile row at the bottom of the dashboard sidebar, which opens a menu."
	},
	"dashboard.last_edited": {
		text: "Last edited by {name}, {time}",
		note: "Last line of the skin and device editors: {name} is the staff member, {time} is e.g. '2 hours ago'."
	},
	"dashboard.role.owner": {
		text: "Owner",
		note: "Role shown under the user's name in the dashboard sidebar."
	},
	"dashboard.role.admin": {
		text: "Admin",
		note: "Role shown under the user's name in the dashboard sidebar."
	},
	"dashboard.role.moderator": {
		text: "Moderator",
		note: "Role shown under the user's name in the dashboard sidebar."
	},
	"dashboard.role.translator": {
		text: "Translator",
		note: "Shown under the user's name in the dashboard sidebar for someone with only the Translator badge."
	},
	"dashboard.section.home": { text: "Home", note: "Dashboard section: the start page." },
	"dashboard.section.players": { text: "Players", note: "Dashboard section: the player editor." },
	"dashboard.section.skins": { text: "Skins", note: "Dashboard section: the skin editor." },
	"dashboard.section.requests": {
		text: "Skin requests",
		note: "Dashboard section: skins players asked to add, to approve or decline. Sits in the Requests group."
	},
	"dashboard.section.setups": {
		text: "Setups to link",
		note: "Dashboard page listing devices players typed that aren't linked to the catalog yet."
	},
	"dashboard.section.reports": {
		text: "Reports",
		note: "Dashboard section: players, skins and devices that players reported, to resolve or dismiss. Sits in the Requests group."
	},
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
	"dashboard.section.activity": {
		text: "Activity",
		note: "Dashboard section: the log of what staff did, newest first. Sits in the Manage group."
	},
	"dashboard.section.team": {
		text: "Team",
		note: "Dashboard section: the Owner gives people the Admin or Moderator role."
	},
	"dashboard.section.deleted": {
		text: "Deleted",
		note: "Dashboard section: deleted players, skins and devices, which the Owner can restore. Also named in the 'this player was deleted' error."
	},
	"dashboard.section.docs": {
		text: "Docs",
		note: "Dashboard section at the bottom of the sidebar: the reference of every tag a player's description can use, each with an example and how it renders."
	},
	"dashboard.group.requests": {
		text: "Requests",
		note: "Dashboard sidebar group holding Skin requests and Reports."
	},
	"dashboard.group.content": {
		text: "Content",
		note: "Dashboard sidebar group holding Players, Skins and Devices."
	},
	"dashboard.group.project": {
		text: "Project",
		note: "Dashboard sidebar group holding Roadmap, Translations and Theme: work on the site itself."
	},
	"dashboard.group.manage": {
		text: "Manage",
		note: "Dashboard sidebar group holding Team and Deleted: the Owner's management pages. A verb, as in 'manage the team'."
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
		text: "Drop a .osk to add it as the main link, or click to choose it",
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
	"dashboard.osk.unreadable": {
		text: "Couldn't read that file. Download it again and drop the new copy.",
		note: "Error toast when the browser can't read the dropped .osk (moved, deleted or still downloading)."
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
	"dashboard.setups.tab_waiting": {
		text: "To link ({count})",
		note: "Tab on the Setups to link page: typed devices still waiting for a catalog link."
	},
	"dashboard.setups.tab_ignored": {
		text: "Ignored ({count})",
		note: "Tab on the Setups to link page: typed devices staff chose to ignore."
	},
	"dashboard.setups.none_ignored": {
		text: "Nothing ignored.",
		note: "Empty Ignored tab on the Setups to link page."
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

	"dashboard.players.page_hidden": {
		text: "Hidden",
		note: "Tag on a dashboard player row whose player hid their page; visitors can't see it."
	},

	// --- Sign-ups (Home, Owner only) ---
	"dashboard.signups.title": {
		text: "Sign-ups",
		note: "Owner-only Home card with the switches for automatic pages and logins."
	},
	"dashboard.signups.auto_profiles": {
		text: "Automatic pages",
		note: "Switch: Brazilian players who pass the checks get a page on login."
	},
	"dashboard.signups.auto_profiles_hint": {
		text: "Brazilian players who pass the checks get a page when they log in.",
		note: "Hint under the Automatic pages switch."
	},
	"dashboard.signups.logins": {
		text: "New logins",
		note: "Switch: anyone may sign in. Off = only staff can, people already signed in stay."
	},
	"dashboard.signups.logins_hint": {
		text: "Off: only staff can sign in. Anyone already signed in stays.",
		note: "Hint under the New logins switch."
	},
	"dashboard.signups.made": {
		text: "{count} of {max} pages made in the last hour",
		note: "Under the Sign-ups switches; {max} is the hourly limit."
	},

	// --- Reports (Home) ---
	// --- Activity: what staff did ---
	"dashboard.activity.everyone": {
		text: "Everyone",
		note: "Activity page: the person filter when it isn't filtering."
	},
	"dashboard.activity.everything": {
		text: "Everything",
		note: "Activity page: the filter by part of the site when it isn't filtering."
	},
	"dashboard.activity.person": {
		text: "Person",
		note: "Screen-reader name of the Activity page's first filter, read before its value."
	},
	"dashboard.activity.area": {
		text: "Part of the site",
		note: "Screen-reader name of the Activity page's second filter, read before its value."
	},
	"dashboard.activity.area.setups": {
		text: "Setups",
		note: "Activity page filter: linking and ignoring the devices players typed."
	},
	"dashboard.activity.empty": {
		text: "Nothing here yet",
		note: "The Activity page before any staff action was logged."
	},
	"dashboard.activity.empty_text": {
		text: "What staff do on the site shows up here.",
		note: "Under dashboard.activity.empty."
	},
	"dashboard.activity.no_matches": {
		text: "Nothing matches these filters",
		note: "The Activity page when its filters leave nothing."
	},
	"dashboard.activity.clear_filters": {
		text: "Clear filters",
		note: "Button under dashboard.activity.no_matches."
	},
	"dashboard.activity.load_more": {
		text: "Load more",
		note: "Button at the end of the Activity page: shows older lines."
	},
	"dashboard.activity.loading": {
		text: "Loading…",
		note: "The same button while older lines load."
	},
	"dashboard.activity.gone.player": {
		text: "a deleted player",
		note: "Stands in for a name inside a sentence, e.g. 'edited a deleted player's page'."
	},
	"dashboard.activity.gone.skin": {
		text: "a deleted skin",
		note: "Stands in for a name inside a sentence, e.g. 'resolved the report about a deleted skin'."
	},
	"dashboard.activity.gone.device": {
		text: "a deleted device",
		note: "Stands in for a name inside a sentence, e.g. 'resolved the report about a deleted device'."
	},
	"dashboard.activity.requests.approved": {
		text: "approved the request {item} from {player}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the skin, {player} who asked for it."
	},
	"dashboard.activity.requests.declined": {
		text: "declined the request {item} from {player}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the skin, {player} who asked for it."
	},
	"dashboard.activity.reports.resolved": {
		text: "resolved the report about {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the reported player, skin or device."
	},
	"dashboard.activity.reports.dismissed": {
		text: "dismissed the report about {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the reported player, skin or device."
	},
	"dashboard.activity.setups.linked.one": {
		text: "linked {count} setup to {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the catalog device. Singular."
	},
	"dashboard.activity.setups.linked.other": {
		text: "linked {count} setups to {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the catalog device. Plural."
	},
	"dashboard.activity.setups.ignored.one": {
		text: "ignored {count} setup with {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the device as the player typed it. Singular."
	},
	"dashboard.activity.setups.ignored.other": {
		text: "ignored {count} setups with {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the device as the players typed it. Plural."
	},
	"dashboard.activity.setups.unignored.one": {
		text: "stopped ignoring {count} setup with {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the device as the player typed it. Singular."
	},
	"dashboard.activity.setups.unignored.other": {
		text: "stopped ignoring {count} setups with {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the device as the players typed it. Plural."
	},
	"dashboard.activity.setups.ignored_model": {
		text: "ignored the model {item}",
		note: "Activity page, after the staff member's name ('Ana …'). Every setup with that typed model is ignored."
	},
	"dashboard.activity.setups.unignored_model": {
		text: "stopped ignoring the model {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the typed model."
	},
	"dashboard.activity.skins.added": {
		text: "added the skin {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the skin's name."
	},
	"dashboard.activity.skins.edited": {
		text: "edited the skin {item}: {fields}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the skin's name. {fields} lists what changed, e.g. 'name and images'."
	},
	"dashboard.activity.skins.deleted": {
		text: "deleted the skin {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the skin's name."
	},
	"dashboard.activity.skins.restored": {
		text: "restored the skin {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the skin's name."
	},
	"dashboard.activity.skins.purged": {
		text: "deleted the skin {item} for good",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the skin's name."
	},
	"dashboard.activity.devices.added": {
		text: "added the device {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the device's name."
	},
	"dashboard.activity.devices.edited": {
		text: "edited the device {item}: {fields}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the device's name. {fields} lists what changed, e.g. 'name and images'."
	},
	"dashboard.activity.devices.deleted": {
		text: "deleted the device {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the device's name."
	},
	"dashboard.activity.devices.restored": {
		text: "restored the device {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the device's name."
	},
	"dashboard.activity.devices.purged": {
		text: "deleted the device {item} for good",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the device's name."
	},
	"dashboard.activity.players.added": {
		text: "added the player {item}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the player's name, or dashboard.activity.gone.player."
	},
	"dashboard.activity.players.edited": {
		text: "edited {item}'s page: {fields}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the player's name, or dashboard.activity.gone.player. {fields} lists what changed, e.g. 'name and links'."
	},
	"dashboard.activity.players.deleted": {
		text: "deleted {item}'s page",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the player's name, or dashboard.activity.gone.player."
	},
	"dashboard.activity.players.restored": {
		text: "restored {item}'s page",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the player's name, or dashboard.activity.gone.player."
	},
	"dashboard.activity.players.purged": {
		text: "deleted {item}'s page for good",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the player's name, or dashboard.activity.gone.player."
	},
	"dashboard.activity.players.purged_unnamed": {
		text: "deleted a player's page for good",
		note: "Activity page, after the staff member's name ('Ana …'). The player's name was deleted with the page."
	},
	"dashboard.activity.players.theme_edited": {
		text: "edited {item}'s theme",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the player's name, or dashboard.activity.gone.player."
	},
	"dashboard.activity.players.theme_removed": {
		text: "removed {item}'s theme",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the player's name, or dashboard.activity.gone.player."
	},
	"dashboard.activity.players.sessions_ended": {
		text: "logged {item} out everywhere",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the person whose sessions all ended."
	},
	"dashboard.activity.team.role_given": {
		text: "gave {item} the {role} role",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the person, {role} is Admin or Moderator."
	},
	"dashboard.activity.team.role_changed": {
		text: "changed {item}'s role to {role}",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the person, {role} is Admin or Moderator."
	},
	"dashboard.activity.team.role_removed": {
		text: "removed {item}'s {role} role",
		note: "Activity page, after the staff member's name ('Ana …'). {item} is the person, {role} is Admin or Moderator."
	},
	"dashboard.activity.field.name": {
		text: "name",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.author": {
		text: "author",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.sources": {
		text: "download links",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.extras": {
		text: "extras",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.images": {
		text: "images",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.tags": {
		text: "tags",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.players": {
		text: "players",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.type": {
		text: "type",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.size": {
		text: "size",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.colors": {
		text: "colors",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.photo": {
		text: "photo",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.cover": {
		text: "cover",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.hue": {
		text: "color",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.description": {
		text: "description",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.bio": {
		text: "bio",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.previous_usernames": {
		text: "old usernames",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.links": {
		text: "links",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.badges": {
		text: "badges",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.skins": {
		text: "skins",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.activity.field.setup": {
		text: "setup",
		note: "Activity page: something an edit changed, in a list inside a sentence ('edited the skin X: name and images')."
	},
	"dashboard.reports.title": {
		text: "Reports",
		note: "Home card title linking to the Reports page."
	},
	"dashboard.reports.tab_open": {
		text: "Open ({count})",
		note: "Reports page tab: reports nobody handled yet; {count} is how many."
	},
	"dashboard.reports.tab_handled": {
		text: "Handled",
		note: "Reports page tab: the last 100 resolved or dismissed reports."
	},
	"dashboard.reports.none_open": { text: "No open reports", note: "The Open tab when empty." },
	"dashboard.reports.none_handled": {
		text: "Nothing handled yet",
		note: "The Handled tab when empty."
	},
	"dashboard.reports.deleted_player": {
		text: "Deleted player",
		note: "Stands in for a reported player that was deleted since."
	},
	"dashboard.reports.deleted_skin": {
		text: "Deleted skin",
		note: "Stands in for a reported skin that was deleted since."
	},
	"dashboard.reports.deleted_device": {
		text: "Deleted device",
		note: "Stands in for a reported device that was deleted since."
	},
	"dashboard.reports.reported_by": {
		text: "Reported by {name} · {time}",
		note: "Under a report: who filed it ({name}, their osu! username) and how long ago ({time}, e.g. '2 days ago')."
	},
	"dashboard.reports.handled_by": {
		text: "{status} by {name} · {time}",
		note: "Under a handled report: {status} is Resolved or Dismissed, {name} the staff member, {time} how long ago."
	},
	"dashboard.reports.status.resolved": {
		text: "Resolved",
		note: "A handled report's outcome: staff acted on it."
	},
	"dashboard.reports.status.dismissed": {
		text: "Dismissed",
		note: "A handled report's outcome: staff decided nothing needed fixing."
	},
	"dashboard.reports.resolve": {
		text: "Resolve",
		note: "Button on a report: it was right and was fixed. Opens a small form for a note."
	},
	"dashboard.reports.dismiss": {
		text: "Dismiss",
		note: "Button on a report: nothing to fix. Opens a small form for a note."
	},
	"dashboard.reports.note_label": {
		text: "Note to the reporter (optional)",
		note: "Label of the note field when resolving or dismissing a report; the reporter gets it in their inbox."
	},
	"dashboard.reports.note_placeholder": {
		text: "What was done, or why nothing was",
		note: "Placeholder of the note field when resolving or dismissing a report."
	},
	"dashboard.reports.confirm_resolve": {
		text: "Mark resolved",
		note: "Button that resolves the report and sends the reporter a message."
	},
	"dashboard.reports.confirm_dismiss": {
		text: "Dismiss report",
		note: "Button that dismisses the report and sends the reporter a message."
	},
	"dashboard.reports.resolved_toast": {
		text: "Marked as resolved",
		note: "Toast after resolving a report."
	},
	"dashboard.reports.dismissed_toast": {
		text: "Report dismissed",
		note: "Toast after dismissing a report."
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
		text: "Delete {name}?",
		note: "In the delete confirmation; {name} is the player's name, shown in bold."
	},
	"dashboard.delete_dialog.text.skin": {
		text: "Delete {name}?",
		note: "In the delete confirmation; {name} is the skin's name, shown in bold."
	},
	"dashboard.delete_dialog.text.device": {
		text: "Delete {name}?",
		note: "In the delete confirmation; {name} is the device's name, shown in bold."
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

	// --- List filter chips and dashboard-only search filters ---
	"dashboard.filter.player_has": {
		text: "Has skins, setup, links or bio",
		note: "Search help: what the 'has:' filter matches on the dashboard player list."
	},
	"dashboard.filter.has.skins": {
		text: "Uses at least one skin",
		note: "Search suggestion for 'has:skins' on the dashboard player list."
	},
	"dashboard.filter.has.images": {
		text: "Has preview images",
		note: "Search suggestion for 'has:images' on the dashboard skin list."
	},
	"dashboard.filter.synced": {
		text: "Last refreshed from osu!",
		note: "Search help: what the 'synced:' date filter matches (synced:before(30d))."
	},
	"dashboard.filter.has_setup": {
		text: "Has setup",
		note: "Filter chip over the player list (has:setup)."
	},
	"dashboard.filter.has_image": {
		text: "Has image",
		note: "Filter chip over the device list (has:image)."
	},
	"dashboard.filter.used_by": {
		text: "Used by this player",
		note: "Search help: what the 'player:' filter does in the skin list."
	},
	"dashboard.filter.no_skins": {
		text: "No skins",
		note: "Filter chip over the player list (!has:skins)."
	},
	"dashboard.filter.no_setup": {
		text: "No setup",
		note: "Filter chip over the player list (!has:setup)."
	},
	"dashboard.filter.not_synced": {
		text: "Not synced",
		note: "Filter chip over the player list (synced:before(30d)): not refreshed from osu! in 30 days."
	},
	"dashboard.filter.no_players": {
		text: "No players",
		note: "Filter chip over the skin list (!has:players)."
	},
	"dashboard.filter.no_images": {
		text: "No images",
		note: "Filter chip over the skin and device lists (!has:images, !has:image)."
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
	},

	// --- Players ---
	"dashboard.players.empty": {
		text: "No players yet",
		note: "Empty state filling the dashboard's players section when there are none."
	},
	"dashboard.players.search": {
		text: "Search players",
		note: "Search box over the dashboard's player list."
	},
	"dashboard.players.filter": {
		text: "Filter players",
		note: "Screen-reader name of the filter chips over the player list."
	},
	"dashboard.players.select": {
		text: "Select a player",
		note: "Editor pane while no player is open."
	},
	"dashboard.players.gone": {
		text: "This player doesn't exist anymore",
		note: "Editor pane when the open player was deleted or the link is wrong."
	},
	"dashboard.players.back": {
		text: "Back to players",
		note: "Link under 'This player doesn't exist anymore'."
	},
	"dashboard.players.setup_count": {
		text: "Setup {filled}/6",
		note: "On a player row, beside the skin count: how many of the six setup cards are filled."
	},
	"dashboard.players.subtitle": {
		text: "osu! #{id}",
		note: "Under the player's name in the editor: their osu! account number."
	},
	"dashboard.players.sync": {
		text: "Sync with osu!",
		note: "Player editor's ⋯ menu: refresh name, cover and old names from osu!."
	},
	"dashboard.players.synced": {
		text: "Synced from osu!",
		note: "Toast after 'Sync with osu!'."
	},
	"dashboard.players.sync_all": {
		text: "Sync all",
		note: "Button over the player list: refreshes every player's name, cover and old names from osu!."
	},
	"dashboard.players.sync_all.running": {
		text: "Syncing {done}/{total}",
		note: "Screen-reader name of the 'Sync all' button while it runs; on screen it shows only the numbers."
	},
	"dashboard.players.sync_all.done.one": {
		text: "{count} player synced from osu!",
		note: "Toast when 'Sync all' ends, singular."
	},
	"dashboard.players.sync_all.done.other": {
		text: "{count} players synced from osu!",
		note: "Toast when 'Sync all' ends, plural."
	},
	"dashboard.players.sync_all.stopped": {
		text: "Sync stopped: {reason}",
		note: "Toast when 'Sync all' gives up after several failures; {reason} is the last error, a full sentence."
	},
	"dashboard.players.sync_all.missing": {
		text: "Not found on osu! ({total}): {names}",
		note: "Under the 'Sync all' toast: players whose osu! account is gone or restricted."
	},
	"dashboard.players.sync_all.failed.one": {
		text: "{count} failed, try again later",
		note: "Under the 'Sync all' toast: a player whose request failed, singular."
	},
	"dashboard.players.sync_all.failed.other": {
		text: "{count} failed, try again later",
		note: "Under the 'Sync all' toast: players whose request failed, plural."
	},
	"dashboard.players.deleted": { text: "Player deleted", note: "Toast after deleting a player." },
	"dashboard.players.saved": {
		text: "Player saved",
		note: "Toast after saving the player editor."
	},
	"dashboard.players.view_profile": {
		text: "View profile ↗",
		note: "Link next to the player's osu! number, opens their public page in a new tab."
	},
	"dashboard.players.tab.profile": {
		text: "Profile",
		note: "Player editor tab: name, bio, badges…"
	},
	"dashboard.players.tab.skins": {
		text: "Skins · {count}",
		note: "Player editor tab with how many skins they use."
	},
	"dashboard.players.tab.links": {
		text: "Links · {count}",
		note: "Player editor tab with how many links they have."
	},
	"dashboard.players.tab.setup": {
		text: "Setup · {filled}/6",
		note: "Player editor tab with how many of the 6 setup cards are filled."
	},
	"dashboard.players.cover": {
		text: "Cover URL",
		note: "Player editor: link of the banner image."
	},
	"dashboard.players.bio": { text: "Bio", note: "Player editor: the short text under the name." },
	"dashboard.players.old_names": {
		text: "Previous usernames",
		note: "Player editor: the player's old osu! names."
	},
	"dashboard.players.old_names_hint": {
		text: "(searchable, shown on the profile)",
		note: "Next to 'Previous usernames'."
	},
	"dashboard.players.old_names_placeholder": {
		text: "Type a name and press Enter",
		note: "Placeholder of the previous usernames field."
	},
	"dashboard.players.badges": {
		text: "Badges",
		note: "Player editor: badges for what the player did for the site."
	},
	"dashboard.players.give_badge": {
		text: "Give {badge}",
		note: "Screen-reader name of the switch that gives a badge, e.g. 'Give Contributor'."
	},
	"dashboard.players.tier": {
		text: "Tier",
		note: "Label of a badge's level number (Supporter III)."
	},
	"dashboard.players.description": {
		text: "Description (About tab)",
		note: "Player editor: the long text on the player's About tab."
	},
	"dashboard.players.no_setup": {
		text: "No setup yet.",
		note: "Player editor's Setup tab when the player filled no card."
	},
	"dashboard.players.edit_setup": {
		text: "Edit on profile ↗",
		note: "Link on the Setup tab: setups are edited on the player's page, opens in a new tab."
	},
	"dashboard.players.no_skins": {
		text: "No skins assigned yet.",
		note: "Player editor's Skins tab when the player uses none."
	},
	"dashboard.players.skins_hint": {
		text: "Drag to reorder · first shows first",
		note: "Over the player's skins: the order is the order on their page."
	},
	"dashboard.players.hidden": {
		text: "hidden from profile",
		note: "Under a skin the player hid from their page."
	},
	"dashboard.players.show_skin": {
		text: "Show on profile",
		note: "Button on a hidden skin: show it on the player's page again."
	},
	"dashboard.players.hide_skin": {
		text: "Hide from profile",
		note: "Button on a skin: keep it assigned but hide it on the player's page."
	},

	// --- Skins ---
	"dashboard.skins.empty": {
		text: "No skins yet",
		note: "Empty state filling the dashboard's skins section when there are none."
	},
	"dashboard.skins.search": {
		text: "Search skins",
		note: "Search box over the dashboard's skin list."
	},
	"dashboard.skins.filter": {
		text: "Filter skins",
		note: "Screen-reader name of the filter chips over the skin list."
	},
	"dashboard.skins.select": { text: "Select a skin", note: "Editor pane while no skin is open." },
	"dashboard.skins.gone": {
		text: "This skin doesn't exist anymore",
		note: "Editor pane when the open skin was deleted or the link is wrong."
	},
	"dashboard.skins.back": {
		text: "Back to skins",
		note: "Link under 'This skin doesn't exist anymore'."
	},
	"dashboard.skins.view_skin": {
		text: "View skin ↗",
		note: "Link next to the skin's author in the editor, opens its public page in a new tab."
	},
	"dashboard.skins.no_author": {
		text: "No author",
		note: "Under the skin's name in the editor when its author is empty."
	},
	"dashboard.skins.download": {
		text: "Download link",
		note: "Skin editor: link to the .osk file."
	},
	"dashboard.skins.invalid_url": {
		text: "Enter a valid URL.",
		note: "Under the download link when it isn't a link."
	},
	"dashboard.skins.extras": {
		text: "Extras link",
		note: "Skin editor: optional link to a separate download with the skin's extra elements (other cursors, hitsounds). Shown as an Extras button on the skin page."
	},
	"dashboard.skins.extras_hint": {
		text: "(optional, its own button on the skin page)",
		note: "Skin editor: small hint after the Extras link label."
	},
	"dashboard.skins.needs_extras_link": {
		text: "Enter a valid extras link.",
		note: "Error toast when saving a skin whose extras link isn't a link."
	},
	"dashboard.skins.add_source": {
		text: "Add link",
		note: "Skin editor: adds another download link (a mirror) under the existing ones."
	},
	"dashboard.skins.main_source": {
		text: "Main",
		note: "Skin editor: tag on the first download link, the one the Download button uses."
	},
	"dashboard.skins.source_label": {
		text: "Download link {n}",
		note: "Screen-reader label of each download link field in the skin editor; {n} is its position."
	},
	"dashboard.skins.remove_source": {
		text: "Remove download link {n}",
		note: "Screen-reader label of the x next to a download link in the skin editor."
	},
	"dashboard.skins.replace_note": {
		text: "Uploaded to Google Drive on save, as the main link.",
		note: "Skin editor, after dropping a new .osk."
	},
	"dashboard.skins.used_by": {
		text: "Used by",
		note: "Screen-reader name of the skin editor's player list."
	},
	"dashboard.skins.used_by_count": {
		text: "Used by · {count}",
		note: "Skin editor: heading over the players using the skin."
	},
	"dashboard.skins.nobody": {
		text: "Nobody uses this skin",
		note: "Skin editor when no player uses the skin."
	},
	"dashboard.skins.nobody_text": {
		text: "Assign it to a player, or delete it to free up space.",
		note: "Under 'Nobody uses this skin'."
	},
	"dashboard.skins.assign": {
		text: "Assign",
		note: "Button under 'Nobody uses this skin' that opens the player picker."
	},
	"dashboard.skins.unassign": {
		text: "Unassign {name}",
		note: "Screen-reader name of the × on a player using the skin."
	},
	"dashboard.skins.deleted": { text: "Skin deleted", note: "Toast after deleting a skin." },
	"dashboard.skins.saved": { text: "Skin saved", note: "Toast after saving the skin editor." },
	"dashboard.skins.needs_name": {
		text: "Give the skin a name.",
		note: "Error toast when saving a skin with an empty name."
	},
	"dashboard.skins.needs_link": {
		text: "Enter a valid download link.",
		note: "Error toast when saving a skin whose download link isn't a link."
	},
	"dashboard.skins.images": {
		text: "Images",
		note: "Screen-reader name of the skin editor's image list."
	},
	"dashboard.skins.images_count": {
		text: "Images · {count}",
		note: "Skin editor: heading over the skin's preview images."
	},
	"dashboard.skins.images_hint": {
		text: "Drag to reorder · first is the thumbnail · drop files anywhere to add",
		note: "Under the Images heading."
	},
	"dashboard.skins.add_images": { text: "Add images", note: "Button that picks image files." },
	"dashboard.skins.no_images": {
		text: "No images yet.",
		note: "Skin editor when the skin has no images."
	},
	"dashboard.skins.drop_images": {
		text: "Drop images to add them to {name}",
		note: "Shown over the page while dragging files onto it; {name} is the skin."
	},
	"dashboard.skins.drop_images_unnamed": {
		text: "Drop images to add them to this skin",
		note: "The same, while the skin has no name."
	},
	"dashboard.skins.image_alt": {
		text: "Image {n}",
		note: "Screen-reader name of a skin image; {n} is its place in the list."
	},
	"dashboard.skins.remove_image": {
		text: "Remove image {n}",
		note: "Screen-reader name of the × on a skin image."
	},
	"dashboard.skins.thumbnail": {
		text: "Thumbnail",
		note: "Badge on the first image: the one shown in lists."
	},

	// --- Devices ---
	"dashboard.devices.empty": {
		text: "No devices yet",
		note: "Empty state filling the dashboard's devices section when there are none."
	},
	"dashboard.devices.search": {
		text: "Search devices",
		note: "Search box over the dashboard's device list."
	},
	"dashboard.devices.filter": {
		text: "Filter devices",
		note: "Screen-reader name of the device type chips over the device list."
	},
	"dashboard.devices.select": {
		text: "Select a device",
		note: "Editor pane while no device is open."
	},
	"dashboard.devices.gone": {
		text: "This device doesn't exist anymore",
		note: "Editor pane when the open device was deleted or the link is wrong."
	},
	"dashboard.devices.back": {
		text: "Back to devices",
		note: "Link under 'This device doesn't exist anymore'."
	},
	"dashboard.devices.sync_now": {
		text: "Sync now",
		note: "Button that imports the tablet list from OpenTabletDriver now."
	},
	"dashboard.devices.sync_slow": {
		text: "The sync is taking longer than usual. Check back in a few minutes.",
		note: "Error toast when the OpenTabletDriver import hasn't finished after two minutes."
	},
	"dashboard.devices.deleted": { text: "Device deleted", note: "Toast after deleting a device." },
	"dashboard.devices.saved": {
		text: "Device saved",
		note: "Toast after saving the device editor."
	},
	"dashboard.devices.width": {
		text: "Width (mm)",
		note: "Device editor: a tablet's full width in millimeters."
	},
	"dashboard.devices.height": {
		text: "Height (mm)",
		note: "Device editor: a tablet's full height in millimeters."
	},
	"dashboard.devices.imported": {
		text: "Imported from OpenTabletDriver ({path}). Edits stay until OTD changes this file.",
		note: "Device editor, on a tablet from the OpenTabletDriver import; {path} is its file, shown as code."
	},
	"dashboard.devices.wait_for_image": {
		text: "Wait for the background removal to finish.",
		note: "Error toast when saving a device while its image is still being cleaned."
	},
	"dashboard.devices.needs_name": {
		text: "Give the device a name.",
		note: "Error toast when saving a device with an empty name."
	},
	"dashboard.devices.bad_width": {
		text: "Width must be a positive number.",
		note: "Error toast when a tablet's width isn't a number above 0."
	},
	"dashboard.devices.bad_height": {
		text: "Height must be a positive number.",
		note: "Error toast when a tablet's height isn't a number above 0."
	},

	// --- Devices: colors ---
	"dashboard.devices.colors": {
		text: "Colors",
		note: "Device editor for a mouse or keyboard: heading of its photos, one per color."
	},
	"dashboard.devices.colors_hint": {
		text: "One photo per color. The first is the default, and players pick theirs when there are two or more.",
		note: "Under the Colors heading."
	},
	"dashboard.devices.add_color": {
		text: "Add color",
		note: "Tile at the end of the color tiles that adds a color."
	},
	"dashboard.devices.only_photo": {
		text: "Photo",
		note: "A color tile's caption while the device has one unnamed photo."
	},
	"dashboard.devices.default_color": {
		text: "Default",
		note: "Tooltip and screen-reader text of the star on the first color: its photo is the device's default."
	},
	"dashboard.devices.color_name": {
		text: "Color name",
		note: "Label of the selected color's name field; players see this name in their color select."
	},
	"dashboard.devices.color_placeholder": {
		text: "Black",
		note: "Placeholder of the color name field: an example color."
	},
	"dashboard.devices.name_optional": {
		text: "Optional while there's only one color.",
		note: "Under the color name field while the device has a single color."
	},
	"dashboard.devices.make_default": {
		text: "Make default",
		note: "Button that moves the selected color first, so its photo becomes the default."
	},
	"dashboard.devices.remove_color": {
		text: "Remove color",
		note: "Button that removes the selected color and its photo."
	},
	"dashboard.devices.color_photo": {
		text: "Photo",
		note: "Heading of the selected color's photo in the device editor."
	},
	"dashboard.devices.color_n": {
		text: "Color {n}",
		note: "Caption of an unnamed color tile; {n} is its position."
	},
	"dashboard.devices.no_color_photo": {
		text: "No photo. The default color's photo is shown for this color.",
		note: "Shown in place of the photo while a color other than the first has none."
	},

	// --- Devices: image ---
	"dashboard.devices.image": {
		text: "Image",
		note: "Device editor: heading of the device's photo."
	},
	"dashboard.devices.image_hint": {
		text: "Drop a file anywhere to set it",
		note: "Under the Image heading."
	},
	"dashboard.devices.drop_image": {
		text: "Drop an image for {name}",
		note: "Shown over the page while dragging a file onto it; {name} is the device."
	},
	"dashboard.devices.drop_image_unnamed": {
		text: "Drop an image for this device",
		note: "The same, while the device has no name."
	},
	"dashboard.devices.replace_image": {
		text: "Replace",
		note: "Button that picks a new image for a device that has one."
	},
	"dashboard.devices.add_image": { text: "Add image", note: "Button that picks a device's image." },
	"dashboard.devices.no_image": {
		text: "No image yet. The type icon is shown instead.",
		note: "Device editor when the device has no image."
	},
	"dashboard.devices.kept_original": {
		text: "{error}. Kept the original.",
		note: "Error toast when the background removal failed; {error} says why."
	},
	"dashboard.devices.remove_bg": {
		text: "Remove white background",
		note: "Switch under a picked device photo."
	},
	"dashboard.devices.remove_bg_hint": {
		text: "Works on white or near-white product photos. White parts touching the background get removed too, so check the preview.",
		note: "Under 'Remove white background'."
	},
	"dashboard.devices.adjust": {
		text: "Adjust",
		note: "Fold-out with the background removal's settings."
	},
	"dashboard.devices.tolerance": {
		text: "Tolerance",
		note: "Slider: how far from white still counts as background."
	},
	"dashboard.devices.tolerance_hint": {
		text: "Raise it to remove a light shadow touching the device. Too high eats light parts.",
		note: "Under the Tolerance slider."
	},
	"dashboard.devices.margin": {
		text: "Margin",
		note: "Slider: empty space kept around the device, in pixels."
	},
	"dashboard.devices.edge": {
		text: "Edge cleanup",
		note: "Slider: how many pixels of the device's edge are cleaned of white."
	},
	"dashboard.devices.remove_shadow": {
		text: "Remove shadow",
		note: "Switch: keep only the biggest piece of the photo."
	},
	"dashboard.devices.remove_shadow_hint": {
		text: "Keeps only the biggest piece. Turn off if a separate part goes missing.",
		note: "Under 'Remove shadow'."
	},
	"dashboard.devices.removing_bg": {
		text: "Removing background…",
		note: "Over the device photo while the background is being removed."
	},
	"dashboard.devices.all_white": {
		text: "The image looks all white",
		note: "Why the background removal failed: nothing but white was found."
	},
	"dashboard.devices.too_big": {
		text: "The cleaned image is over 8MB even compressed",
		note: "Why the background removal failed: the result is too big to upload."
	},
	"dashboard.devices.unreadable": {
		text: "Couldn't read that image",
		note: "Why the background removal failed: the file isn't an image the browser can open."
	},

	// --- Roadmap (card titles, summaries and notes are the Owner's own text, never keys) ---
	"dashboard.roadmap.stage.ideas": {
		text: "Ideas",
		note: "Roadmap column: things that might be done someday."
	},
	"dashboard.roadmap.stage.backlog": {
		text: "Backlog",
		note: "Roadmap column: decided, waiting for their turn."
	},
	"dashboard.roadmap.stage.planning": {
		text: "Planning",
		note: "Roadmap column: being designed."
	},
	"dashboard.roadmap.stage.building": {
		text: "Building",
		note: "Roadmap column: being built."
	},
	"dashboard.roadmap.stage.shipped": {
		text: "Shipped",
		note: "Roadmap column: done and live on the site."
	},
	"dashboard.roadmap.search": {
		text: "Search cards",
		note: "Search box over the roadmap; cards that don't match fade."
	},
	"dashboard.roadmap.idea": {
		text: "Idea",
		note: "Button over the roadmap that adds a new idea card."
	},
	"dashboard.roadmap.stages": {
		text: "Stages",
		note: "Screen-reader name of the column tabs on phones."
	},
	"dashboard.roadmap.new_idea": {
		text: "New idea",
		note: "Screen-reader name of the field that adds an idea card."
	},
	"dashboard.roadmap.new_idea_placeholder": {
		text: "New idea, Enter to add",
		note: "Placeholder of the field that adds an idea card."
	},
	"dashboard.roadmap.open": {
		text: "Open {title}",
		note: "Screen-reader name of a card on the board; {title} is the card's title."
	},
	"dashboard.roadmap.done": {
		text: "Done",
		note: "Screen-reader name of the check mark on a finished card."
	},
	"dashboard.roadmap.done_item": {
		text: "Done: {title}",
		note: "Screen-reader name of the checkbox of a card inside a feature."
	},
	"dashboard.roadmap.needs": {
		text: "needs {title}",
		note: "Chip on a card waiting on another card; {title} is that card."
	},
	"dashboard.roadmap.parts.one": {
		text: "{count} part · {done}/{total}",
		note: "Chip on a feature: how many sub-features it has, then finished/all cards. Singular."
	},
	"dashboard.roadmap.parts.other": {
		text: "{count} parts · {done}/{total}",
		note: "Chip on a feature: how many sub-features it has, then finished/all cards. Plural."
	},
	"dashboard.roadmap.fold_shipped": {
		text: "Fold Shipped",
		note: "Screen-reader name of the button that folds the Shipped column into a strip."
	},
	"dashboard.roadmap.show_shipped.one": {
		text: "Show {count} shipped card",
		note: "Screen-reader name of the folded Shipped strip, singular."
	},
	"dashboard.roadmap.show_shipped.other": {
		text: "Show {count} shipped cards",
		note: "Screen-reader name of the folded Shipped strip, plural."
	},
	"dashboard.roadmap.shipped_count": {
		text: "Shipped · {count}",
		note: "The folded Shipped strip, written sideways."
	},

	// --- Roadmap: card drawer ---
	"dashboard.roadmap.inside_of": {
		text: "Inside {title}",
		note: "Top of an open card that sits inside a feature; goes back to the feature."
	},
	"dashboard.roadmap.stage": {
		text: "Stage",
		note: "Screen-reader name of the stage menu of an open card."
	},
	"dashboard.roadmap.size": {
		text: "Size",
		note: "Screen-reader name of the size menu (S, M, L…) of an open card."
	},
	"dashboard.roadmap.size_value": {
		text: "Size {size}",
		note: "The size menu showing the card's size, e.g. 'Size M'."
	},
	"dashboard.roadmap.no_size": {
		text: "No size",
		note: "The size menu when the card has none, and its first option."
	},
	"dashboard.roadmap.added": {
		text: "Added {date}",
		note: "When the card was made, e.g. 'Added Dec (12) 3, 2026'."
	},
	"dashboard.roadmap.shipped_on": {
		text: "· shipped {date}",
		note: "After 'Added …' on a shipped card."
	},
	"dashboard.roadmap.card_title": {
		text: "Title",
		note: "Screen-reader name of the open card's title field."
	},
	"dashboard.roadmap.summary": {
		text: "Summary",
		note: "Open card: short text shown on the card."
	},
	"dashboard.roadmap.summary_placeholder": {
		text: "One or two lines, shown on the card",
		note: "Placeholder of the Summary field."
	},
	"dashboard.roadmap.spec": {
		text: "Spec",
		note: "Open card: path to the design document (docs/…)."
	},
	"dashboard.roadmap.plan": {
		text: "Plan",
		note: "Open card: path to the implementation plan (docs/…)."
	},
	"dashboard.roadmap.pr": {
		text: "PR",
		note: "Open card: the GitHub pull request number. Usually kept as 'PR'."
	},
	"dashboard.roadmap.needs_label": {
		text: "Needs",
		note: "Open card: the cards it waits on."
	},
	"dashboard.roadmap.stop_waiting": {
		text: "Stop waiting on {title}",
		note: "Screen-reader name of the × on a card it waits on."
	},
	"dashboard.roadmap.add_need": {
		text: "Add a card this waits on",
		note: "Screen-reader name of the 'Waits on…' menu."
	},
	"dashboard.roadmap.waits_on_menu": {
		text: "Waits on…",
		note: "Menu in an open card that picks a card it waits on."
	},
	"dashboard.roadmap.inside": {
		text: "Inside",
		note: "Open card: heading over the cards inside it."
	},
	"dashboard.roadmap.done_count": {
		text: "· {done}/{total} done",
		note: "After 'Inside': how many of the cards inside are finished."
	},
	"dashboard.roadmap.notes": { text: "Notes", note: "Open card: longer notes." },
	"dashboard.roadmap.notes_placeholder": {
		text: "Files, decisions, what done looks like",
		note: "Placeholder of the Notes field."
	},
	"dashboard.roadmap.deleted_card": {
		text: "Deleted card",
		note: "Stands in for a card it waits on that was deleted."
	},
	"dashboard.roadmap.add_idea": {
		text: "Add an idea",
		note: "Field at the end of a feature's cards that adds one."
	},
	"dashboard.roadmap.add_idea_to": {
		text: "Add an idea to {title}",
		note: "Screen-reader name of that field; {title} is the feature."
	},

	// --- Roadmap: card menu, grouping, icons ---
	"dashboard.roadmap.actions_for": {
		text: "Actions for {title}",
		note: "Screen-reader name of a card's ⋯ menu."
	},
	"dashboard.roadmap.move_to": {
		text: "Move to",
		note: "Card menu: submenu of stages to move it to."
	},
	"dashboard.roadmap.add_to_feature": {
		text: "Add to feature",
		note: "Card menu: submenu of features to put it inside."
	},
	"dashboard.roadmap.group_with": {
		text: "Group with",
		note: "Card menu: submenu of cards to make a new feature with."
	},
	"dashboard.roadmap.waits_on": {
		text: "Waits on",
		note: "Card menu: submenu of cards it waits on."
	},
	"dashboard.roadmap.show_inside": {
		text: "Show inside on the card",
		note: "Card menu: list the cards inside a feature on the board."
	},
	"dashboard.roadmap.ungroup": {
		text: "Ungroup",
		note: "Card menu: breaks a feature up, its cards go back on the board."
	},
	"dashboard.roadmap.delete_title.one": {
		text: "Delete {title} and its {count} card?",
		note: "Confirmation before deleting a feature, singular."
	},
	"dashboard.roadmap.delete_title.other": {
		text: "Delete {title} and its {count} cards?",
		note: "Confirmation before deleting a feature, plural."
	},
	"dashboard.roadmap.delete_text": {
		text: "This can't be undone. To keep the cards, ungroup it first.",
		note: "Under the feature delete confirmation."
	},
	"dashboard.roadmap.new_feature": {
		text: "New feature",
		note: "Title of the dialog that names a feature made from two cards."
	},
	"dashboard.roadmap.ship_together": {
		text: "“{first}” and “{second}” ship together.",
		note: "Under 'New feature'; the two card titles."
	},
	"dashboard.roadmap.feature_name": {
		text: "Feature name",
		note: "Field in the New feature dialog."
	},
	"dashboard.roadmap.group_them": {
		text: "Group them",
		note: "Submit button of the New feature dialog."
	},
	"dashboard.roadmap.icon_change": {
		text: "Icon: {icon}. Change it",
		note: "Screen-reader name of a card's icon button; {icon} is the icon's name."
	},
	"dashboard.roadmap.add_icon": {
		text: "Add an icon",
		note: "Screen-reader name of the icon button of a card with none."
	},
	"dashboard.roadmap.search_icons": {
		text: "Search icons",
		note: "Screen-reader name of the icon search box."
	},
	"dashboard.roadmap.search_icons_placeholder": {
		text: "Search Lucide icons",
		note: "Placeholder of the icon search box. Lucide is the icon set's name."
	},
	"dashboard.roadmap.loading_icons": {
		text: "Loading icons…",
		note: "Icon picker while the icon list loads."
	},
	"dashboard.roadmap.no_icon": {
		text: "No icon matches “{query}”",
		note: "Icon picker when the search finds nothing."
	},
	"dashboard.roadmap.use_icon": {
		text: "Use {name}",
		note: "Screen-reader name of an icon in the picker; {name} is the icon's name."
	},
	"dashboard.roadmap.remove_icon": {
		text: "Remove icon",
		note: "Icon picker button that clears the card's icon."
	},

	// --- Team ---
	"dashboard.team.add_title": {
		text: "Add someone",
		note: "Team page card that gives someone a role."
	},
	"dashboard.team.who": {
		text: "osu! name or id",
		note: "Team page: field for the person's osu! name or account number."
	},
	"dashboard.team.who_placeholder": {
		text: "e.g. NYASH or 12976255",
		note: "Placeholder of that field: an example name and number."
	},
	"dashboard.team.role": { text: "Role", note: "Team page: the role menu (Moderator or Admin)." },
	"dashboard.team.add": { text: "Add", note: "Team page: button that gives the role." },
	"dashboard.team.roles_text": {
		text: "Moderators work the request queue and file reports. Admins also edit and delete players, skins and devices. Only you give badges, see deleted items and manage the team.",
		note: "Team page: what each role can do. 'You' is the Owner reading it."
	},
	"dashboard.team.list_title": {
		text: "Admins and Moderators",
		note: "Team page card listing everyone with a role."
	},
	"dashboard.team.nobody": { text: "Nobody yet", note: "Team page when nobody has a role." },
	"dashboard.team.just_you": {
		text: "It's just you, the Owner.",
		note: "Under 'Nobody yet'."
	},
	"dashboard.team.role_of": {
		text: "Role of {name}",
		note: "Screen-reader name of a team member's role menu."
	},
	"dashboard.team.no_player": {
		text: "No player with that name; use their osu! id",
		note: "Error toast when the typed name matches no player on the site."
	},
	"dashboard.team.added": {
		text: "Added as {role}",
		note: "Toast after giving someone a role; {role} is Admin or Moderator."
	},
	"dashboard.team.osu_id": {
		text: "osu! {id}",
		note: "Stands in for a name we don't know, with the osu! account number."
	},

	// --- Deleted ---
	"dashboard.deleted.intro": {
		text: "Only you see these. Anyone who deleted them sees them as gone. Restore brings back everything as it was.",
		note: "Under the Deleted page's title; 'you' is the Owner."
	},
	"dashboard.deleted.empty": {
		text: "Nothing deleted",
		note: "The Deleted page when nothing was deleted."
	},
	"dashboard.deleted.by_player": {
		text: "Deleted by the player · {ago} · gone for good on {date}",
		note: "Under a page its player deleted: when, and the day the daily cleanup deletes it for good."
	},
	"dashboard.deleted.by": {
		text: "Deleted by {name} · {ago}",
		note: "Under a deleted item: who deleted it and when ('3 days ago')."
	},
	"dashboard.deleted.someone": {
		text: "someone",
		note: "Stands in for {name} in 'Deleted by' when we don't know who."
	},
	"dashboard.deleted.restore": { text: "Restore", note: "Button that brings a deleted item back." },
	"dashboard.deleted.purge": {
		text: "Delete for good",
		note: "Button that deletes an item for good; also the confirm button."
	},
	"dashboard.deleted.purge_title": {
		text: "Delete {name} for good?",
		note: "Confirmation before deleting for good."
	},
	"dashboard.deleted.purge_text": {
		text: "It's gone from the database, and its files go to the trash. This can't be undone.",
		note: "Under 'Delete … for good?'."
	},
	"dashboard.deleted.keep": {
		text: "Keep it",
		note: "Cancel button of the 'Delete for good?' confirmation."
	},
	"dashboard.deleted.restored": {
		text: "{name} is back",
		note: "Toast after restoring an item."
	},
	"dashboard.deleted.purged": {
		text: "{name} was deleted for good",
		note: "Toast after deleting an item for good."
	},

	// --- Theme (Owner's design tool; token names like layer-3 or accent-color stay as they are) ---
	// --- Theme: preview (sample content of a made-up player page) ---
	"dashboard.osk.invalid": {
		text: "That file isn't a valid .osk",
		note: "Error toast when a dropped .osk can't be opened."
	},

	// --- Requests: players' skin requests and the review screen ---
	"dashboard.home.waiting": {
		text: "Waiting for you",
		note: "Title of the card at the top of dashboard Home listing work waiting for staff: skin requests, open reports, devices to link. Hidden when nothing waits."
	},
	"dashboard.home.more_players": {
		text: "+{count} more",
		note: "Setups to link on dashboard Home: after the first few players who typed a model, how many other players typed it too."
	},
	"dashboard.home.roadmap": {
		text: "Roadmap",
		note: "Title of the dashboard Home card that shows what's being built now and what's next from the roadmap."
	},
	"dashboard.home.roadmap_now": {
		text: "Now",
		note: "Label over the roadmap features being built right now, on dashboard Home."
	},
	"dashboard.home.roadmap_next": {
		text: "Next",
		note: "Label over the roadmap features planned next, on dashboard Home."
	},
	"dashboard.home.reports_count.one": {
		text: "{count} open report",
		note: "Home card row linking to the Reports page, singular."
	},
	"dashboard.home.reports_count.other": {
		text: "{count} open reports",
		note: "Home card row linking to the Reports page, plural."
	},
	"dashboard.home.setups_count.one": {
		text: "{count} device to link",
		note: "Home card row linking to the Setups to link page, singular: typed devices waiting for a catalog link."
	},
	"dashboard.home.setups_count.other": {
		text: "{count} devices to link",
		note: "Home card row linking to the Setups to link page, plural."
	},
	"dashboard.home.skin_requests_count.one": {
		text: "{count} skin request",
		note: "Row in Home's 'Waiting for you' card linking to the Skin requests page, singular."
	},
	"dashboard.home.skin_requests_count.other": {
		text: "{count} skin requests",
		note: "Row in Home's 'Waiting for you' card linking to the Skin requests page, plural."
	},
	"dashboard.requests.empty": {
		text: "No requests waiting",
		note: "Requests section: empty state when no player request is pending."
	},
	"dashboard.requests.empty_text": {
		text: "When a player asks for a new skin, it shows up here.",
		note: "Requests section: text under the empty state."
	},
	"dashboard.requests.select": {
		text: "Pick a request to review",
		note: "Requests section: editor area before a request is picked."
	},
	"dashboard.requests.gone": {
		text: "This request isn't waiting anymore",
		note: "Review screen: the request was handled, cancelled or never existed."
	},
	"dashboard.requests.back": {
		text: "Back to requests",
		note: "Review screen: link back to the list from the 'not waiting anymore' state."
	},
	"dashboard.requests.by": {
		text: "{name} · {when}",
		note: "Requests list row and review header: who sent it and how long ago, e.g. 'nyash · 2 hours ago'."
	},
	"dashboard.requests.sent": {
		text: "Sent by {name} on {date}",
		note: "Review screen header: the requester and the date the request was sent."
	},
	"dashboard.requests.download": {
		text: "Download from player's link",
		note: "Review screen: button that opens the player's download link in a new tab."
	},
	"dashboard.requests.view_profile": {
		text: "View profile",
		note: "Review screen header: link to the requester's public profile."
	},
	"dashboard.requests.duplicate": {
		text: "Already on the site?",
		note: "Review screen: warning title when a live skin has the same name as the request or its .osk."
	},
	"dashboard.requests.duplicate_text": {
		text: "A skin with this name exists: {name}. If it's the same skin, decline and point the player to it.",
		note: "Review screen: duplicate warning text; {name} is the existing skin, shown as a link."
	},
	"dashboard.requests.duplicate_reason": {
		text: "This skin is already on the site: add {name} from your Skins tab",
		note: "Decline dialog: reason filled in when the requested skin matches one on the site; {name} is that skin."
	},
	"dashboard.requests.screenshots": {
		text: "Screenshots",
		note: "Review screen: heading of the request's screenshots."
	},
	"dashboard.requests.screenshots_hint": {
		text: "Kept screenshots become the skin's images, in this order. Drag to reorder.",
		note: "Review screen: hint under the screenshots heading."
	},
	"dashboard.requests.keep": {
		text: "Keep",
		note: "Review screen: label of the switch that keeps a screenshot as a skin image."
	},
	"dashboard.requests.view_screenshot": {
		text: "View {slot} bigger",
		note: "Screen-reader label of a screenshot tile on the request review page; clicking it opens the screenshot fullscreen. {slot} is the screenshot's name, like 'Gameplay 1'."
	},
	"dashboard.requests.keep_slot": {
		text: "Keep {slot}",
		note: "Review screen: screen-reader name of a screenshot's keep switch; {slot} is the slot label."
	},
	"dashboard.requests.from_player": {
		text: "Player: {value}",
		note: "Review screen: choice that uses the value the player typed for a name or author."
	},
	"dashboard.requests.from_file": {
		text: "From file: {value}",
		note: "Review screen: choice that uses the value read from the .osk for a name or author."
	},
	"dashboard.requests.osk_required": {
		text: "Drop the .osk to approve. Download it from the player's link first.",
		note: "Review screen: note under the .osk drop zone while no file is picked."
	},
	"dashboard.requests.approve": {
		text: "Approve",
		note: "Review screen: button that creates the skin and puts it on the player's profile."
	},
	"dashboard.requests.approving": {
		text: "Approving…",
		note: "Review screen: approve button while it runs."
	},
	"dashboard.requests.approved": {
		text: "Approved {name}",
		note: "Toast after approving a request; {name} is the new skin."
	},
	"dashboard.requests.decline": {
		text: "Decline",
		note: "Review screen: button that opens the decline dialog."
	},
	"dashboard.requests.decline_title": {
		text: "Decline {name}?",
		note: "Decline dialog title; {name} is the requested skin."
	},
	"dashboard.requests.decline_text": {
		text: "The player gets a message with your reason, and the screenshots are deleted.",
		note: "Decline dialog description."
	},
	"dashboard.requests.reason": {
		text: "Reason",
		note: "Decline dialog: label of the optional reason field."
	},
	"dashboard.requests.declining": {
		text: "Declining…",
		note: "Decline dialog: confirm button while it runs."
	},
	"dashboard.requests.declined": {
		text: "Declined {name}",
		note: "Toast after declining a request; {name} is the requested skin."
	},
	"dashboard.sessions.end": {
		text: "Log out everywhere",
		note: "Owner's action in the player editor's menu and on Team rows: ends all of a person's sessions; also the confirm button."
	},
	"dashboard.sessions.confirm_title": {
		text: "Log {name} out everywhere?",
		note: "Confirm dialog title; {name} is the person."
	},
	"dashboard.sessions.confirm_body": {
		text: "All their sessions end now. They can log in again.",
		note: "Confirm dialog text before ending a person's sessions."
	},
	"dashboard.sessions.done": {
		text: "{name} was logged out everywhere",
		note: "Toast after ending a person's sessions; {name} is the person."
	}
} as const satisfies Record<string, Entry>;
