// Two morphs, both started from onNavigate in +layout.svelte:
// - a player's list row and their profile header (scope data-morph-player="<osuId>", parts
//   data-morph="avatar" | "name" | "cover");
// - a skin card (skins list, a profile, ...) and its skin page (scope data-morph-skin="<skinId>",
//   parts data-morph="skin-image" | "skin-name").
// layout.css names the parts of the scope marked data-morphing. The mark only exists during that
// navigation, because a transition name must be unique on the page and would otherwise morph
// unrelated players or skins.

const PROFILE = /^\/player\/(\d+)$/;
const SKIN = /^\/skins\/([^/]+)$/;

// The player to morph: only between the players list and a profile, both ways. Profile to profile
// would blend two players, so it never morphs.
export function morphPlayer(from: URL | undefined, to: URL | undefined): number | null {
	if (!from || !to) return null;
	const profile = from.pathname === "/" ? to.pathname : to.pathname === "/" ? from.pathname : null;
	const match = profile?.match(PROFILE);
	return match ? Number(match[1]) : null;
}

// Pages that show skin cards: the skins list and a profile.
const hasSkinCards = (url: URL) => url.pathname === "/skins" || PROFILE.test(url.pathname);

// The skin to morph: between a page with skin cards and that skin's page, both ways. Skin page to
// skin page ("More from these players") would blend two skins, so it never morphs.
export function morphSkin(from: URL | undefined, to: URL | undefined): string | null {
	if (!from || !to) return null;
	const skin = hasSkinCards(from) ? to.pathname : hasSkinCards(to) ? from.pathname : null;
	const match = skin?.match(SKIN);
	return match ? decodeURIComponent(match[1]) : null;
}

let marks = 0;

// Null when the scope isn't on screen (scrolled away or filtered out): then nothing morphs and the
// page just fades.
function mark(selector: string): (() => void) | null {
	const scope = document.querySelector<HTMLElement>(selector);
	if (!scope) return null;
	const box = scope.getBoundingClientRect();
	if (box.bottom <= 0 || box.top >= innerHeight || box.right <= 0 || box.left >= innerWidth) {
		return null;
	}
	// Each mark has its own id. A second navigation mid-morph (Back) marks the same scope before the
	// first transition's cleanup runs; that cleanup must leave the newer mark alone, or the Back
	// would fade instead of morphing.
	const id = String(++marks);
	scope.dataset.morphing = id;
	return () => {
		if (scope.dataset.morphing === id) delete scope.dataset.morphing;
	};
}

function scopeSelector(from: URL | undefined, to: URL | undefined): string | null {
	const osuId = morphPlayer(from, to);
	if (osuId !== null) return `[data-morph-player="${osuId}"]`;
	const skinId = morphSkin(from, to);
	if (skinId !== null) return `[data-morph-skin="${CSS.escape(skinId)}"]`;
	return null;
}

type Morph = {
	// Once the new page has rendered.
	markNew(): void;
	// When the transition ends or is skipped: marks left behind would morph the next navigation.
	clear(): void;
};

// Marks the old page's side before its snapshot. Null when this navigation doesn't morph.
export function startMorph(from: URL | undefined, to: URL | undefined): Morph | null {
	const selector = scopeSelector(from, to);
	if (selector === null) return null;
	const clearOld = mark(selector);
	if (!clearOld) return null;
	let clearNew: (() => void) | null = null;
	return {
		markNew() {
			// The old snapshot is taken and the old page gone, so its mark has done its job.
			clearOld();
			clearNew = mark(selector);
		},
		clear() {
			clearOld();
			clearNew?.();
		}
	};
}
