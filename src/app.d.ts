declare global {
	namespace App {
		interface Error {
			message: string;
			errorId?: string;
		}
		interface Locals {
			user: { osu_id: number } | null;
		}
		interface PageState {
			/** The roadmap drawer was opened from the board, so Back closes it. */
			cardOpened?: boolean;
		}
		interface PageData {
			user: import("$lib/types").AuthUser | null;
		}
	}
}

export {};
