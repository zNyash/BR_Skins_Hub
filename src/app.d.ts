declare global {
	namespace App {
		interface Error {
			message: string;
			errorId?: string;
		}
		interface Locals {
			user: import("$lib/server/auth").LocalUser | null;
		}
		interface PageState {
			/** The roadmap card whose drawer is open (null: closed), set by shallow routing. */
			card?: string | null;
			/** The roadmap drawer was opened from the board, so Back closes it. */
			cardOpened?: boolean;
		}
		interface PageData {
			user: import("$lib/types").AuthUser | null;
		}
	}
}

export {};
