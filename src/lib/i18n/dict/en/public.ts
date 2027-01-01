import type { Entry } from "../../core";

export default {
	// --- Navbar, footer, account menu ---
	"public.nav.home_label": {
		text: "BR Skins Hub, home",
		note: "Screen-reader name of the site logo in the navbar, which links to the players list."
	},
	"public.nav.players": {
		text: "Players",
		note: "Navbar link to the players list. Also the players list's browser-tab title."
	},
	"public.nav.skins": {
		text: "Skins",
		note: "Navbar link to the skins list. Also the skins list's browser-tab title."
	},
	"public.nav.dashboard": {
		text: "Dashboard",
		note: "Navbar link to the staff dashboard, shown only to staff."
	},
	"public.footer.made_by": {
		text: "Made by",
		note: "Footer of every public page, followed by the site creator's name as a link."
	},
	"public.motion.label": {
		text: "Animations",
		note: "Name of the setting that picks how much the site moves, on the Settings window's Appearance section."
	},
	"public.motion.menu": {
		text: "Animations: {choice}",
		note: "Footer menu button; {choice} is the picked option, e.g. 'System'."
	},
	"public.motion.system": {
		text: "System",
		note: "Animations option: follow the device's own reduced motion setting."
	},
	"public.motion.reduced": {
		text: "Reduced",
		note: "Animations option: things fade instead of moving."
	},
	"public.motion.full": {
		text: "Full",
		note: "Animations option: every animation plays, even if the device asks for less."
	},
	"public.user.skin_page": {
		text: "My page",
		note: "Account menu (click your avatar in the navbar): opens your own player page."
	},
	"public.user.settings": {
		text: "Settings",
		note: "Account menu: opens the Settings tab of your own player page."
	},
	"public.user.osu_profile": {
		text: "osu! Profile",
		note: "Account menu: opens your profile on the osu! website in a new tab."
	},
	"public.user.logout": { text: "Logout", note: "Account menu: signs you out." },
	"public.user.login": {
		text: "Log in",
		note: "Navbar button for visitors who aren't signed in; signs in with osu!."
	},

	"public.update.available": {
		text: "A new version of the site is out",
		note: "Toast shown when the site was updated while the page was open."
	},
	"public.update.refresh": {
		text: "Refresh",
		note: "Button in the new-version toast that reloads the page."
	},

	"public.login_notice.checks": {
		text: "Pages are for Brazilian players with an osu! account at least a year old, 20 hours played and plays in 6 different months.",
		note: "Toast after a login that got no player page because the account didn't pass the checks."
	},
	"public.login_notice.paused": {
		text: "New pages are paused for now. Log in again later to get yours.",
		note: "Toast after a login that got no player page because new pages are paused or the hourly limit was hit."
	},
	"public.login_notice.self_deleted": {
		text: "Your page was deleted. Message the site owner on osu! by {date} to get it back.",
		note: "Toast when a player who deleted their own page logs in again; {date} is the last day to ask for it back."
	},
	"public.login_notice.message_owner": {
		text: "Message on osu!",
		note: "Button in the deleted-page toast; opens the site owner's osu! profile."
	},
	"public.login_notice.rate_limited": {
		text: "Too many logins from your connection. Wait a minute and try again.",
		note: "Toast when a connection tried to log in too many times in a minute."
	},
	"public.login_notice.logins_paused": {
		text: "Logins are paused for now. Try again later.",
		note: "Toast when the Owner paused new logins and the visitor tried to sign in."
	},

	"public.login_notice.session_ended": {
		text: "Your session ended. Log in again.",
		note: "Toast when the visitor's login was ended, from Settings or by the site owner."
	},

	// --- Error page ---
	"public.error.not_found_title": {
		text: "Not found",
		note: "Browser-tab title of the 404 page."
	},
	"public.error.title": {
		text: "Error",
		note: "Browser-tab title of the error page for anything other than a 404."
	},
	"public.error.not_found_heading": {
		text: "This page doesn't exist",
		note: "Big heading of the 404 page."
	},
	"public.error.heading": {
		text: "Something went wrong",
		note: "Big heading of the error page when the server failed."
	},
	"public.error.reference": {
		text: "Reference: {id}",
		note: "Small line on the error page with the error's id, to quote when reporting it."
	},
	"public.error.player_not_found": {
		text: "Player not found",
		note: "Line under the 404 heading when a player page's link points to no player."
	},
	"public.error.skin_not_found": {
		text: "Skin not found",
		note: "Line under the 404 heading when a skin page's link points to no skin."
	},
	"public.error.back_skins": {
		text: "Back to skins",
		note: "Error page button, when the missing page was a skin."
	},
	"public.error.back_players": {
		text: "Back to players",
		note: "Error page button that goes back to the players list."
	},

	// --- Players list ---
	"public.players.recently_active": {
		text: "Recently active",
		note: "Heading over the row of players who edited their page lately, on the players list."
	},
	"public.players.search_placeholder": {
		text: "Search players",
		note: "Placeholder of the search box on the players list."
	},
	"public.players.skin_count.one": {
		text: "{count} skin",
		note: "A player's skin count on their row in the players list, singular."
	},
	"public.players.skin_count.other": {
		text: "{count} skins",
		note: "A player's skin count on their row in the players list, plural."
	},
	"public.players.setup_cards": {
		text: "Setup: {cards}",
		note: "Screen-reader text for the small icons on a player's row; {cards} lists the setup cards they filled, e.g. 'Tablet, Keyboard'."
	},
	"public.players.show": {
		text: "Show",
		note: "Label of the control above the players list that picks what each row spells out: the setup icons or one device."
	},
	"public.players.show_setup": {
		text: "Setup",
		note: "Option of the Show control: each row shows the small icons of the setup cards the player filled."
	},
	"public.players.show_menu": {
		text: "Show: {choice}",
		note: "The Show control on phones, a menu button; {choice} is the picked option, e.g. 'Keyboard'."
	},
	"public.players.sort": {
		text: "Sort",
		note: "Screen-reader label of the sort chips above the players list."
	},
	"public.players.sort_order": {
		text: "Order: {order}",
		note: "Label of the button that flips the players list's order; {order} is the current one, e.g. 'A–Z' or 'most first'."
	},
	"public.players.no_device": {
		text: "Not listed",
		note: "Screen-reader text for the dash on a row whose player didn't list the device the Show control picked."
	},

	// --- Skins list and skin cards ---
	"public.skins.search_placeholder": {
		text: "Search skins",
		note: "Placeholder of the search box on the skins list and on a player's Skins tab."
	},
	"public.load_more": {
		text: "Load more",
		note: "Button under a long list of skin cards that shows the next batch."
	},
	"public.load_more_left": {
		text: "({count} left)",
		note: "After 'Load more': how many cards are still not shown."
	},
	"public.skin.hidden_by_player": {
		text: "Hidden by the player",
		note: "Tooltip of the eye icon on a skin card the player hid from their page (shown to staff)."
	},
	"public.skin.used_by_prefix": {
		text: "Used by",
		note: "Screen-reader text before the names under a skin card, e.g. 'Used by nyash +2'."
	},
	"public.skin.downloads_suffix": {
		text: "downloads",
		note: "Screen-reader word after the download count on a skin card."
	},
	"public.skin.downloads.one": {
		text: "{count} download",
		note: "Download count in a skin's search-result caption, singular."
	},
	"public.skin.downloads.other": {
		text: "{count} downloads",
		note: "Download count in a skin's search-result caption, plural."
	},
	"public.skin.by": {
		text: "by {author}",
		note: "Who made a skin, e.g. 'by cosuichi'. Under the skin's name in the image viewer and in search captions."
	},
	"public.skin.title_by": {
		text: "{name} by {author}",
		note: "Browser-tab title of a skin page, e.g. 'Rafis Skin by cosuichi'."
	},

	// --- Skin page ---
	"public.skin.download": {
		text: "Download .osk",
		note: "Main button on a skin page (and in its image viewer) that downloads the skin file."
	},
	"public.skin.extras": {
		text: "Extras",
		note: "Button on a skin page next to Download: downloads the skin's extra elements (other cursors, hitsounds), a separate file."
	},
	"public.skin.more_sources": {
		text: "Other download sources",
		note: "Screen-reader label of the arrow next to Download on a skin page, when the skin has several download links."
	},
	"public.skin.main_source": {
		text: "Main",
		note: "Small tag on the first entry of the download sources menu: the link the Download button uses."
	},
	"public.skin.by_prefix": {
		text: "by",
		note: "Before the skin author's name on the skin page, e.g. 'by cosuichi'. The name may be a link."
	},
	"public.skin.downloads_label": {
		text: "Downloads",
		note: "Label next to the download count in the skin page's info panel."
	},
	"public.skin.added": {
		text: "Added",
		note: "Label next to when the skin was added to the site, in the skin page's info panel."
	},
	"public.skin.copy_link": {
		text: "Copy link to this skin",
		note: "Screen-reader name of the link button next to Download on a skin page."
	},
	"public.skin.no_players": {
		text: "No players are using this skin yet.",
		note: "Skin page, where the list of players using the skin would be."
	},
	"public.skin.used_by.one": {
		text: "Used by {count} player",
		note: "Heading over the players using a skin, on the skin page, singular."
	},
	"public.skin.used_by.other": {
		text: "Used by {count} players",
		note: "Heading over the players using a skin, on the skin page, plural."
	},
	"public.skin.more_players.one": {
		text: "Show {count} more player",
		note: "Screen-reader label of the +N circle after the first faces under Used by, on the skin page."
	},
	"public.skin.more_players.other": {
		text: "Show {count} more players",
		note: "Screen-reader label of the +N circle after the first faces under Used by, on the skin page, plural."
	},
	"public.skin.more_from": {
		text: "More from these players",
		note: "Heading over the skins that this skin's players also use, on the skin page."
	},
	"public.skin.show_less": {
		text: "Show less",
		note: "Button beside Used by that folds the faces back to the first ones, on the skin page."
	},

	// --- Image carousel and viewer ---
	"public.carousel.view_full": {
		text: "View preview {n} full size",
		note: "Screen-reader name of a skin preview image on the skin page; clicking opens it big."
	},
	"public.carousel.previous": {
		text: "Previous preview",
		note: "Arrow button on a skin's preview images."
	},
	"public.carousel.next": {
		text: "Next preview",
		note: "Arrow button on a skin's preview images."
	},
	"public.viewer.image_alt": {
		text: "Preview {n} of {name}",
		note: "Alt text of a big preview image in the fullscreen viewer; {name} is the skin's name."
	},
	"public.viewer.previous": {
		text: "Previous image",
		note: "Arrow button in the fullscreen image viewer."
	},
	"public.viewer.next": {
		text: "Next image",
		note: "Arrow button in the fullscreen image viewer."
	},
	"public.viewer.thumbnail": {
		text: "Preview {n}",
		note: "Screen-reader name of a thumbnail at the bottom of the fullscreen image viewer."
	},

	// --- Search ---
	"public.search.empty.players": {
		text: "No players found",
		note: "Shown instead of the list when a search on a players list matches nothing."
	},
	"public.search.empty.skins": {
		text: "No skins found",
		note: "Shown instead of the list when a search on a skins list matches nothing."
	},
	"public.search.empty.devices": {
		text: "No devices found",
		note: "Shown instead of the list when a search on the device list matches nothing."
	},
	"public.search.nothing_matches": {
		text: 'Nothing matches "{query}".',
		note: "Under 'No … found'; {query} is what the visitor typed."
	},
	"public.search.clear": {
		text: "Clear search",
		note: "Button that empties the search box (also the x inside the box)."
	},
	"public.search.shown": {
		text: "{shown} of {total} shown",
		note: "Under a search box: how many items match out of all of them."
	},
	"public.search.all": {
		text: "All",
		note: "First filter chip over a dashboard list (players, skins, devices): no filter, with the full count."
	},
	"public.search.heading_sort": {
		text: "Sort by",
		note: "Heading of the search suggestions panel while typing 'sort:'."
	},
	"public.search.heading_filters": {
		text: "Filters",
		note: "Heading of the search suggestions panel."
	},
	"public.search.keys": {
		text: "Tab complete · Enter search · !key:value excludes · Esc close",
		note: "Keyboard help at the bottom of the search suggestions panel. Keep the keys and '!key:value' as written."
	},
	"public.search.top_result": {
		text: "top result",
		note: "Inside the search box while typing, right after the keys 'Ctrl Enter': what they open. Keep it short."
	},
	"public.search.sort_description": {
		text: "Order the list",
		note: "Search suggestion: what 'sort:' does."
	},
	"public.search.number_hint": {
		text: "A number",
		note: "Search suggestion hint when a number is expected, e.g. inside 'downloads:over(…)'."
	},
	"public.search.date_hint": {
		text: "A date: a year, month or day",
		note: "Search suggestion hint when a date is expected, e.g. inside 'updated:after(…)'."
	},
	"public.search.or_date_hint": {
		text: "Or a date: a year, month or day",
		note: "Search suggestion hint under the before/after suggestions of a date filter."
	},
	"public.search.before": {
		text: "Before this date",
		note: "Search suggestion: what 'before(…)' does on a date filter."
	},
	"public.search.after": {
		text: "After this date",
		note: "Search suggestion: what 'after(…)' does on a date filter."
	},
	"public.search.over": {
		text: "More than this",
		note: "Search suggestion: what 'over(…)' does on a number filter."
	},
	"public.search.under": {
		text: "Fewer than this",
		note: "Search suggestion: what 'under(…)' does on a number filter."
	},
	"public.search.ascending": {
		text: "ascending",
		note: "Search suggestion for a sort with no better word: sorts from low to high."
	},
	"public.search.descending": {
		text: "descending",
		note: "Search suggestion for a sort with no better word: sorts from high to low."
	},
	"public.search.default_sort": {
		text: "{order} · default",
		note: "Search suggestion for the list's default sort; {order} is e.g. 'newest first'."
	},
	"public.search.newest_first": {
		text: "newest first",
		note: "Search suggestion: direction of a date sort."
	},
	"public.search.oldest_first": {
		text: "oldest first",
		note: "Search suggestion: direction of a date sort."
	},
	"public.search.most_first": {
		text: "most first",
		note: "Search suggestion: direction of a count sort (downloads, views…)."
	},
	"public.search.fewest_first": {
		text: "fewest first",
		note: "Search suggestion: direction of a count sort (downloads, views…)."
	},
	"public.search.first_to_last": {
		text: "first to last",
		note: "Search suggestion: the player's own skin order, as they arranged it."
	},
	"public.search.last_to_first": {
		text: "last to first",
		note: "Search suggestion: the player's own skin order, reversed."
	},
	"public.search.a_to_z": {
		text: "A–Z",
		note: "Search suggestion: sort by name in alphabetical order."
	},
	"public.search.z_to_a": {
		text: "Z–A",
		note: "Search suggestion: sort by name in reverse alphabetical order."
	},
	"public.search.field.updated": {
		text: "When it last changed",
		note: "Search suggestion: what the 'updated:' filter matches."
	},
	"public.search.field.added": {
		text: "When the player joined the hub",
		note: "Search suggestion: what the 'added:' filter matches on the players list."
	},
	"public.search.field.uploaded": {
		text: "When the skin was added",
		note: "Search suggestion: what the 'uploaded:' filter matches on skin lists."
	},
	"public.search.field.tag": {
		text: "Has this tag",
		note: "Search suggestion: what the 'tag:' filter matches."
	},
	"public.search.field.downloads": {
		text: "How many times it was downloaded",
		note: "Search suggestion: what the 'downloads:' filter matches."
	},
	"public.search.field.author": {
		text: "Who made the skin",
		note: "Search suggestion: what the 'author:' filter matches."
	},
	"public.search.field.badge": {
		text: "Has this badge",
		note: "Search suggestion: what the 'badge:' filter matches on the players list."
	},
	"public.search.field.device_type": {
		text: "Kind of device",
		note: "Search suggestion: what the 'type:' filter matches on the device list."
	},
	"public.search.field.player_has": {
		text: "Has a setup, links or a bio",
		note: "Search suggestion: what the 'has:' filter matches on the players list."
	},
	"public.search.field.device_has": {
		text: "Has a picture",
		note: "Search suggestion: what the 'has:' filter matches on the device list."
	},
	"public.search.field.skin_has": {
		text: "Used by players",
		note: "Search suggestion: what the 'has:' filter matches on the skins list."
	},
	"public.search.has.setup": {
		text: "Filled any setup card · add :mouse, :full…",
		note: "Search suggestion for 'has:setup'. Keep ':mouse' and ':full' as written: they are typed."
	},
	"public.search.has.setup_card": {
		text: "Filled the {card} card",
		note: "Search suggestion for 'has:setup:<card>'; {card} is the typed card name, e.g. 'mouse'."
	},
	"public.search.has.setup_full": {
		text: "Filled every card (tablet or mouse)",
		note: "Search suggestion for 'has:setup:full'."
	},
	"public.search.has.links": {
		text: "Has any link · add :twitch, :youtube…",
		note: "Search suggestion for 'has:links'. Keep ':twitch' and ':youtube' as written: they are typed."
	},
	"public.search.has.link_to": {
		text: "Links to {site}",
		note: "Search suggestion for 'has:links:<site>'; {site} is the typed site, e.g. 'twitch'."
	},
	"public.search.has.link_other": {
		text: "Links to another site",
		note: "Search suggestion for 'has:links:custom', a link to a site with no icon of its own."
	},
	"public.search.has.bio": {
		text: "Wrote a bio",
		note: "Search suggestion for 'has:bio'."
	},
	"public.search.has.image": {
		text: "Has a picture",
		note: "Search suggestion for 'has:image' on the device list."
	},
	"public.search.has.players": {
		text: "Used by at least one player · add (3) for at least 3",
		note: "Search suggestion for 'has:players' on the skins list. Keep '(3)' as written."
	},
	"public.search.aka": {
		text: "aka {name}",
		note: "Next to a player's name in search results, when they were found by an old username {name}."
	},

	// --- Badges ---
	"public.badge.maintainer.label": {
		text: "Maintainer",
		note: "Badge on a player's profile: they write code for the site."
	},
	"public.badge.maintainer.description": {
		text: "Writes code for the site and keeps helping with it",
		note: "Shown when the Maintainer badge is opened on a profile."
	},
	"public.badge.contributor.label": {
		text: "Contributor",
		note: "Badge on a player's profile: they suggested a feature that was built."
	},
	"public.badge.contributor.description": {
		text: "Suggested a feature that was built",
		note: "Shown when the Contributor badge is opened on a profile."
	},
	"public.badge.bug_hunter.label": {
		text: "Bug Hunter",
		note: "Badge on a player's profile: they found a bug that got fixed."
	},
	"public.badge.bug_hunter.description": {
		text: "Found a bug that got fixed",
		note: "Shown when the Bug Hunter badge is opened on a profile."
	},
	"public.badge.supporter.label": {
		text: "Supporter",
		note: "Badge on a player's profile: they support the site with money."
	},
	"public.badge.supporter.description": {
		text: "Supports the site with money",
		note: "Shown when the Supporter badge is opened on a profile."
	},
	"public.badge.translator.label": {
		text: "Translator",
		note: "Badge on a player's profile: they help translate the site."
	},
	"public.badge.translator.description": {
		text: "Helps translate the site",
		note: "Shown when the Translator badge is opened on a profile."
	},
	"public.staff.owner.label": {
		text: "Owner",
		note: "Staff badge on the profile of the person who made and runs the site."
	},
	"public.staff.owner.description": {
		text: "Made and runs the site",
		note: "Shown when the Owner badge is opened on a profile."
	},
	"public.staff.admin.label": {
		text: "Admin",
		note: "Staff badge on an admin's profile."
	},
	"public.staff.admin.description": {
		text: "Runs the site: ask them for help",
		note: "Shown when the Admin badge is opened on a profile."
	},
	"public.staff.moderator.label": {
		text: "Moderator",
		note: "Staff badge on a moderator's profile."
	},
	"public.staff.moderator.description": {
		text: "Keeps an eye on the site: ask them for help",
		note: "Shown when the Moderator badge is opened on a profile."
	},

	// --- Device picker ---
	"public.device_picker.loading": {
		text: "Loading devices…",
		note: "In the device list under a model field, while the list loads."
	},
	"public.device_picker.error": {
		text: "Couldn't load the list. You can still type the model.",
		note: "In the device list under a model field, when the list failed to load."
	},
	"public.device_picker.keep_typed": {
		text: "Not listed? Keep {model} as typed",
		note: "Last row of the device list: uses the typed {model} (shown in quotes) instead of a listed device."
	},
	"public.device_picker.keys": {
		text: "↑ ↓ move · Enter choose · Esc close",
		note: "Keyboard help at the bottom of the device list. Keep the key names."
	},

	// --- Player page: header, tabs, sidebar ---
	"public.profile.avatar_alt": {
		text: "{name}'s profile picture",
		note: "Alt text of the big avatar on a player page; {name} is the player."
	},
	"public.profile.old_names": {
		text: "Old names",
		note: "Tooltip of the clock button next to a player's name that lists their old osu! usernames."
	},
	"public.profile.also_known_as": {
		text: "Also known as",
		note: "Heading of the old usernames popover on a player page."
	},
	"public.profile.badges": {
		text: "Badges",
		note: "Screen-reader name of the row of badges under a player's name."
	},
	"public.profile.views.one": {
		text: "{count} profile view",
		note: "View count in a player page's header, singular."
	},
	"public.profile.views.other": {
		text: "{count} profile views",
		note: "View count in a player page's header, plural."
	},
	"public.profile.content": {
		text: "Profile content",
		note: "Screen-reader name of the tabbed part of a player page."
	},
	"public.profile.sections": {
		text: "Profile sections",
		note: "Screen-reader name of the tab bar on a player page."
	},
	"public.profile.tab.skins": { text: "Skins", note: "Tab on a player page: their skins." },
	"public.profile.tab.about": {
		text: "About",
		note: "Tab on a player page: their longer description."
	},
	"public.profile.tab.setup": {
		text: "Setup",
		note: "Tab on a player page: their tablet, keyboard, mouse, monitor, in-game settings and PC."
	},
	"public.profile.show_fewer": {
		text: "Show fewer skins",
		note: "Skins tab: hides again the skins the player hid from their page."
	},
	"public.profile.show_all": {
		text: "Show all skins ({count} more)",
		note: "Skins tab: also shows the {count} skins the player hid from their page."
	},
	"public.profile.sidebar": {
		text: "Player",
		note: "Screen-reader name of the side column with the player's bio and links."
	},
	"public.profile.bio": {
		text: "Bio",
		note: "Title of the card with the player's short bio, beside their skins."
	},
	"public.profile.read_more": {
		text: "Read more",
		note: "Link under the bio that opens the About tab."
	},
	"public.profile.links": {
		text: "Links",
		note: "Title of the player's links (Twitch, YouTube…) beside their skins."
	},

	// --- Player page: skin cards ---
	"public.profile.skin_hidden": {
		text: "Hidden from the page",
		note: "Tooltip of the eye icon on a skin the player hid (seen after 'Show all skins')."
	},
	"public.profile.skin_main": {
		text: "Main",
		note: "Small badge on a player's main skin (the one they play with most)."
	},
	"public.profile.skin_others.one": {
		text: "other player uses it",
		note: "Screen-reader text after '+1' on a skin card: one other player uses this skin."
	},
	"public.profile.skin_others.other": {
		text: "other players use it",
		note: "Screen-reader text after '+3' on a skin card: that many other players use this skin."
	},
	"public.profile.skin_also_used_by": {
		text: "Also used by {names}",
		note: "Tooltip of the '+N' on a skin card; {names} lists the other players."
	},

	// --- Player page: links ---
	"public.link.website": {
		text: "Website",
		note: "Name of a player's link to a site with no icon of its own, e.g. 'Website: example.com'."
	},
	"public.link.copy_title": {
		text: "{name} (copy username)",
		note: "Tooltip of a Discord link on a player page; clicking copies the username. {name} is 'Discord: user'."
	},
	"public.link.copy_label": {
		text: "{name}, copy username",
		note: "Screen-reader name of a Discord link on a player page. {name} is 'Discord: user'."
	},
	"public.link.copied": {
		text: "Copied",
		note: "Announced to screen readers after a Discord username was copied."
	},
	"public.link.copy_failed": {
		text: "Couldn't copy the Discord username",
		note: "Error toast when copying a Discord username failed."
	},
	"public.link.copy_failed_detail": {
		text: "Your browser blocked clipboard access. Check its permissions for this site.",
		note: "Second line of the toast when copying a Discord username failed."
	},

	// --- Player page: Setup tab (view) ---
	"public.setup.main_input": {
		text: "Main input",
		note: "Badge on the tablet or mouse card: the one the player aims with."
	},
	"public.setup.device.details": {
		text: "{name} details",
		note: "Screen-reader name of a device's name button on a card; it opens the device's dialog. {name} is the device."
	},
	"public.setup.device.colors": {
		text: "Colors",
		note: "Device dialog: label of the buttons that show the photo of each color."
	},
	"public.setup.device.added": {
		text: "Added {date}",
		note: "Device dialog: when the device was added to the catalog, e.g. 'Added Nov (11) 12, 2026'."
	},
	"public.setup.device.updated": {
		text: "Updated {time}",
		note: "Device dialog: when the device was last edited; {time} is e.g. '3 days ago'."
	},
	"public.setup.device.added_by": {
		text: "Added {date} by {name}",
		note: "Device dialog, staff only: the added line with who added it. {name} is a staff member or public.setup.device.otd_sync."
	},
	"public.setup.device.updated_by": {
		text: "Updated {time} by {name}",
		note: "Device dialog, staff only: the updated line with the staff member who edited it; {time} is e.g. '3 days ago'."
	},
	"public.setup.device.otd_sync": {
		text: "OpenTabletDriver sync",
		note: "Device dialog, staff only: stands in for a person on tablets the site imported by itself, as in 'Added Nov 12 by OpenTabletDriver sync'."
	},
	"public.setup.device.report": {
		text: "Report",
		note: "Device dialog: button that opens the report form for this device."
	},
	"public.setup.device.sign_in_to_report": {
		text: "Sign in to report",
		note: "Device dialog: shown to signed-out visitors instead of Report; goes to the osu! login."
	},
	"public.setup.on": { text: "On", note: "A setting that is turned on, e.g. Raw input: On." },
	"public.setup.off": { text: "Off", note: "A setting that is turned off, e.g. Raw input: Off." },
	"public.setup.rt_enabled": {
		text: "Rapid trigger enabled",
		note: "Badge on the keyboard card: the player uses rapid trigger."
	},
	"public.setup.rt_unsupported": {
		text: "No rapid trigger",
		note: "Badge on the keyboard card: the keyboard has no rapid trigger."
	},
	"public.setup.osu_keys": {
		text: "osu! keys",
		note: "Keyboard card: the keys the player taps with."
	},
	"public.setup.switch": { text: "Switch", note: "Keyboard card: the key switch model." },
	"public.setup.actuation": {
		text: "Actuation point",
		note: "Keyboard card: how far a key goes down before it counts, in mm."
	},
	"public.setup.rapid_trigger": {
		text: "Rapid trigger",
		note: "Keyboard card: the rapid trigger distance, in mm."
	},
	"public.setup.rt_press": {
		text: "RT press",
		note: "Keyboard card: rapid trigger distance on press, in mm (when press and release differ)."
	},
	"public.setup.rt_release": {
		text: "RT release",
		note: "Keyboard card: rapid trigger distance on release, in mm (when press and release differ)."
	},
	"public.setup.area": {
		text: "Area",
		note: "Tablet card: the active area, width × height in mm."
	},
	"public.setup.tablet_used": {
		text: "Tablet used",
		note: "Tablet card tile: share of the tablet the area covers."
	},
	"public.setup.past_edge": {
		text: "Past the edge",
		note: "Tablet card tile, instead of the share, when the area is bigger than the tablet."
	},
	"public.setup.speed": {
		text: "Speed",
		note: "Tablet card tile: how many screen pixels one mm of pen moves."
	},
	"public.setup.speed_caption": {
		text: "Pixels per mm",
		note: "Under the Speed tile's number."
	},
	"public.setup.speed_caption_split": {
		text: "Pixels per mm, across · down",
		note: "Under the Speed tile when the horizontal and vertical numbers differ."
	},
	"public.setup.shape": {
		text: "Shape",
		note: "Tablet card tile: the area's width-to-height ratio."
	},
	"public.setup.shape_same": {
		text: "Same as the screen",
		note: "Under the Shape tile when the area has the screen's ratio."
	},
	"public.setup.shape_screen": {
		text: "Screen is {ratio}",
		note: "Under the Shape tile: the screen's ratio, e.g. 1.60 : 1."
	},
	"public.setup.area_past_edge": {
		text: "Area goes past the tablet's edge",
		note: "Warning above the tablet drawing, beside the tablet's size."
	},
	"public.setup.rotation": {
		text: "Rotation",
		note: "Tablet card: the area's rotation in degrees."
	},
	"public.setup.dpi": { text: "DPI", note: "Mouse card: the mouse's DPI." },
	"public.setup.polling_rate": {
		text: "Polling rate",
		note: "Mouse card: how often the mouse reports, in Hz."
	},
	"public.setup.refresh_rate": {
		text: "Refresh rate",
		note: "Monitor card: refresh rate in Hz."
	},
	"public.setup.size": { text: "Size", note: "Monitor card: screen size in inches." },
	"public.setup.inches": {
		text: "in",
		note: "Unit after the monitor size: inches. Keep it short."
	},
	"public.setup.resolution": {
		text: "Resolution",
		note: "Monitor card: screen resolution, e.g. 1920 × 1080."
	},
	"public.setup.sensitivity": {
		text: "Sensitivity",
		note: "In-game card: osu!'s cursor sensitivity (sens)."
	},
	"public.setup.raw_input": {
		text: "Raw input",
		note: "In-game card: osu!'s Raw input setting, On or Off."
	},
	"public.setup.cursor_size": {
		text: "Cursor size",
		note: "In-game card: osu!'s cursor size multiplier."
	},
	"public.setup.frame_limiter": {
		text: "Frame limiter",
		note: "In-game card: osu!'s frame limiter setting."
	},
	"public.setup.audio_offset": {
		text: "Audio offset",
		note: "In-game card: osu!'s audio offset in ms."
	},
	"public.setup.os": { text: "Operating system", note: "PC card: Windows, Linux…" },
	"public.setup.cpu": { text: "CPU", note: "PC card: the processor." },
	"public.setup.gpu": { text: "GPU", note: "PC card: the graphics card." },
	"public.setup.motherboard": { text: "Motherboard", note: "PC card: the motherboard." },
	"public.setup.ram": { text: "RAM", note: "PC card: the memory." },
	"public.setup.cooler": { text: "Cooler", note: "PC card: the CPU cooler." },
	"public.setup.storage": { text: "Storage", note: "PC card: the drives (SSD, HDD…)." },
	"public.setup.area_label": {
		text: "Active area of {w} by {h} mm",
		note: "Screen-reader name of the tablet drawing on the Setup tab."
	},
	"public.setup.no_full_size": {
		text: "Full tablet size not set",
		note: "Under the tablet drawing when the player gave the area but not the tablet's full size."
	},
	"public.setup.no_settings": {
		text: "No settings",
		note: "Opened tablet filter that has no settings."
	},
	"public.setup.no_filters": {
		text: "No filters",
		note: "Tablet card, where the OpenTabletDriver filters would be listed."
	},
	"public.setup.more_filters.one": {
		text: "{count} more filter",
		note: "Tablet card: the button after the filter chips that opens the one that didn't fit."
	},
	"public.setup.more_filters.other": {
		text: "{count} more filters",
		note: "Tablet card: the button after the filter chips that opens the ones that didn't fit."
	},
	"public.setup.filter_count.one": {
		text: "{count} filter",
		note: "Tablet card: the button that opens the tablet's one filter when no chip fits beside it."
	},
	"public.setup.filter_count.other": {
		text: "{count} filters",
		note: "Tablet card: the button that opens the tablet's filters when no chip fits beside them."
	},

	// --- Privacy page ---
	"public.privacy.title": {
		text: "Privacy",
		note: "Browser-tab title of the privacy policy page."
	},
	"public.changelog.title": {
		text: "Changelog",
		note: "Heading and browser-tab title of the public updates page."
	},
	"public.changelog.subtitle": {
		text: "What's new on BR Skins Hub.",
		note: "Short description below the changelog page heading."
	},
	"public.changelog.under_the_hood": {
		text: "Under the hood",
		note: "Disclosure label for implementation details in a changelog update."
	},
	"public.changelog.copy_link": {
		text: "Copy link to {title}",
		note: "Accessible name of the button that copies a changelog update link; {title} is its localized title."
	},
	"public.changelog.new": {
		text: "New updates",
		note: "Screen-reader text next to the footer dot when the changelog has unread updates."
	},

	// --- Sort options (a list's sort; the Skins tab's drag hint names "Custom") ---
	"public.sort.name": { text: "Name", note: "A list sort option: by name." },
	"public.sort.updated": {
		text: "Updated",
		note: "A list sort option: by when it was last updated."
	},
	"public.sort.added": { text: "Added", note: "A list sort option: by when the player was added." },
	"public.sort.uploaded": {
		text: "Uploaded",
		note: "A list sort option: by when the skin was uploaded."
	},
	"public.sort.downloads": { text: "Downloads", note: "A list sort option: by download count." },
	"public.sort.views": { text: "Views", note: "A list sort option: by profile views." },
	"public.sort.skins": { text: "Skins", note: "A list sort option: by skin count." },
	"public.sort.players": {
		text: "Players",
		note: "A list sort option: by how many players use it."
	},
	"public.sort.custom": {
		text: "Custom",
		note: "A list sort option: in the player's own order (their skins list, drag to reorder)."
	}
} as const satisfies Record<string, Entry>;
