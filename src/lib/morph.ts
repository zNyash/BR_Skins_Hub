// The pieces of a player that morph between their list row and their profile header (see
// onNavigate in +layout.svelte). Both sides mark them with data-morph inside a
// data-morph-player="<osuId>" scope; the transition names only exist during that navigation,
// because a name must be unique on the page and would otherwise morph unrelated players.
export const MORPH_PARTS = ["avatar", "name", "cover"] as const;

// Names the player's parts and returns a function that clears them. Null when the player isn't
// on screen (scrolled away or filtered out): then nothing morphs and the page just fades.
export function nameMorphParts(root: ParentNode, osuId: number): (() => void) | null {
	const scope = root.querySelector(`[data-morph-player="${osuId}"]`);
	if (!scope) return null;
	const box = scope.getBoundingClientRect();
	if (box.bottom <= 0 || box.top >= innerHeight || box.right <= 0 || box.left >= innerWidth) {
		return null;
	}

	const named: HTMLElement[] = [];
	for (const part of MORPH_PARTS) {
		const el = scope.querySelector<HTMLElement>(`[data-morph="${part}"]`);
		if (!el) continue;
		el.style.viewTransitionName = `player-${part}`;
		named.push(el);
	}
	return () => {
		for (const el of named) el.style.viewTransitionName = "";
	};
}
