import { REDUCED_MOTION_ATTRIBUTE } from "@brskins/ui/motion";

export const MOTION_CHOICES = ["system", "reduced", "full"] as const;
export type MotionChoice = (typeof MOTION_CHOICES)[number];

// The script in app.html reads the same key before the first paint.
export const MOTION_KEY = "brskins:motion";
const SYSTEM_REDUCED = "(prefers-reduced-motion: reduce)";

let choice = $state<MotionChoice>("system");

function readSaved(): MotionChoice {
	try {
		const saved = localStorage.getItem(MOTION_KEY);
		return MOTION_CHOICES.find((option) => option === saved) ?? "system";
	} catch {
		// Private mode or blocked storage: the choice lasts until the page closes.
		return choice;
	}
}

function apply() {
	const reduced =
		choice === "reduced" || (choice === "system" && matchMedia(SYSTEM_REDUCED).matches);
	document.documentElement.toggleAttribute(REDUCED_MOTION_ATTRIBUTE, reduced);
}

export const motionChoice = {
	get value() {
		return choice;
	},
	set value(next: MotionChoice) {
		choice = next;
		try {
			localStorage.setItem(MOTION_KEY, next);
		} catch {
			// Same as above.
		}
		apply();
	}
};

/** Loads the saved choice and keeps up with the system and other tabs. Returns the cleanup. */
export function followMotionChoice() {
	const reload = () => {
		choice = readSaved();
		apply();
	};
	reload();
	const system = matchMedia(SYSTEM_REDUCED);
	system.addEventListener("change", apply);
	addEventListener("storage", reload);
	return () => {
		system.removeEventListener("change", apply);
		removeEventListener("storage", reload);
	};
}
