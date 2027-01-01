export const CHANGELOG_SEEN_KEY = "brskins:changelog-seen";

let savedDate = $state<string | null>(null);
let followingStorage = $state(false);
let storageBlocked = $state(false);

function validDate(value: string | null): string | null {
	if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

	const timestamp = Date.parse(`${value}T00:00:00Z`);
	if (Number.isNaN(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
		return null;
	}

	return value;
}

function readSavedDate(): string | null {
	try {
		storageBlocked = false;
		return validDate(localStorage.getItem(CHANGELOG_SEEN_KEY));
	} catch {
		storageBlocked = true;
		return null;
	}
}

export const changelogSeen = {
	hasNew(newest: string): boolean {
		if (!followingStorage || storageBlocked) return false;
		return savedDate === null || savedDate < newest;
	},
	mark(newest: string): void {
		if (storageBlocked) return;
		if (!followingStorage) savedDate = readSavedDate();
		if (storageBlocked || (savedDate !== null && savedDate >= newest)) return;

		try {
			localStorage.setItem(CHANGELOG_SEEN_KEY, newest);
			savedDate = newest;
		} catch {
			savedDate = null;
			storageBlocked = true;
		}
	}
};

/** Reads the saved date and listens for changes from other tabs. */
export function followChangelogSeen(): () => void {
	followingStorage = true;
	savedDate = readSavedDate();

	function onStorage(event: StorageEvent) {
		if (event.key !== CHANGELOG_SEEN_KEY && event.key !== null) return;
		storageBlocked = false;
		savedDate = event.key === null ? null : validDate(event.newValue);
	}

	window.addEventListener("storage", onStorage);
	return () => {
		window.removeEventListener("storage", onStorage);
		followingStorage = false;
	};
}
