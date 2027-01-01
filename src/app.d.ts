declare global {
	namespace App {
		interface Error {
			message: string;
			errorId?: string;
		}
		interface Locals {
			user: import("$lib/server/auth").LocalUser | null;
			locale: import("$lib/i18n/core").Locale;
			dict: Record<string, string>;
		}
		interface PageState {
			/** The roadmap card whose drawer is open (null: closed), set by shallow routing. */
			card?: string | null;
			/** The roadmap drawer was opened from the board, so Back closes it. */
			cardOpened?: boolean;
			/** The settings window's open section (null: closed), set by shallow routing. */
			settings?:
				import("./routes/(public)/player/[osuId]/settings/settings-url").SettingsSection | null;
			/** The settings window was opened from the page, so Back closes it. */
			settingsOpened?: boolean;
			/** How many items Load more had drawn, and for which search. */
			loaded?: { listKey: string; count: number };
		}
		interface PageData {
			user: import("$lib/types").AuthUser | null;
			inbox: {
				unread: number;
				messages: import("$convex/_generated/dataModel").Doc<"inbox">[];
			} | null;
			locale: import("$lib/i18n/core").Locale;
			dict: Record<string, string>;
		}
	}
}

export {};
