// A player's list row and their profile header morph into each other (see onNavigate in
// +layout.svelte). Both sides wrap the parts in a data-morph-player="<osuId>" scope and mark them
// with data-morph="avatar" | "name" | "cover"; layout.css names the parts of the scope marked
// data-morphing. The mark only exists during that navigation, because a transition name must be
// unique on the page and would otherwise morph unrelated players.

const PROFILE = /^\/player\/(\d+)$/;

// The player to morph: only between the players list and a profile, both ways. Profile to profile
// would blend two players, so it never morphs.
export function morphPlayer(from: URL | undefined, to: URL | undefined): number | null {
	if (!from || !to) return null;
	const profile = from.pathname === "/" ? to.pathname : to.pathname === "/" ? from.pathname : null;
	const match = profile?.match(PROFILE);
	return match ? Number(match[1]) : null;
}

// Marks the player's scope and returns a function that unmarks it. Null when the player isn't on
// screen (scrolled away or filtered out): then nothing morphs and the page just fades.
function mark(osuId: number): (() => void) | null {
	const scope = document.querySelector<HTMLElement>(`[data-morph-player="${osuId}"]`);
	if (!scope) return null;
	const box = scope.getBoundingClientRect();
	if (box.bottom <= 0 || box.top >= innerHeight || box.right <= 0 || box.left >= innerWidth) {
		return null;
	}
	scope.dataset.morphing = "";
	return () => delete scope.dataset.morphing;
}

export type Morph = {
	// Once the new page has rendered: moves the mark from the old page to the new one.
	markNew(): void;
	// When the transition ends or is skipped: marks left behind would morph the next navigation.
	clear(): void;
};

// Marks the old page's side before its snapshot. Null when this navigation doesn't morph.
export function startMorph(from: URL | undefined, to: URL | undefined): Morph | null {
	const osuId = morphPlayer(from, to);
	if (osuId === null) return null;
	const clearOld = mark(osuId);
	if (!clearOld) return null;
	let clearNew: (() => void) | null = null;
	return {
		markNew() {
			// The old snapshot is taken and the old page gone, so its mark has done its job.
			clearOld();
			clearNew = mark(osuId);
		},
		clear() {
			clearOld();
			clearNew?.();
		}
	};
}
