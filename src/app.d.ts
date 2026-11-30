declare global {
	namespace App {
		interface Error {
			message: string;
			errorId?: string;
		}
		interface Locals {
			user: { osu_id: number } | null;
		}
		interface PageData {
			user: import("$lib/types").AuthUser | null;
		}
	}
}

export {};
