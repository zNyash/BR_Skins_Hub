/** Undo history for an editor draft. Each step is a full snapshot. */
export type History<T> = {
	readonly current: T;
	readonly canUndo: boolean;
	readonly canRedo: boolean;
	/** Back where it started (by value), so there's nothing to lose. */
	readonly atStart: boolean;
	/** Adds a step. A commit with the same group as the previous one replaces it (a drag). */
	commit(next: T, group?: string): void;
	/** The next commit starts a new step, even with the same group. */
	endGroup(): void;
	undo(): T;
	redo(): T;
};

export function createHistory<T>(start: T, limit = 100): History<T> {
	const startKey = JSON.stringify(start);
	let steps: T[] = [structuredClone(start)];
	let index = 0;
	let openGroup: string | undefined;

	return {
		get current() {
			return steps[index];
		},
		get canUndo() {
			return index > 0;
		},
		get canRedo() {
			return index < steps.length - 1;
		},
		get atStart() {
			return JSON.stringify(steps[index]) === startKey;
		},
		commit(next, group) {
			const snapshot = structuredClone(next);
			steps = steps.slice(0, index + 1);
			if (group !== undefined && group === openGroup && index > 0) {
				steps[index] = snapshot;
			} else {
				steps.push(snapshot);
				if (steps.length > limit + 1) steps.shift();
				index = steps.length - 1;
			}
			openGroup = group;
		},
		endGroup() {
			openGroup = undefined;
		},
		undo() {
			openGroup = undefined;
			if (index > 0) index -= 1;
			return steps[index];
		},
		redo() {
			openGroup = undefined;
			if (index < steps.length - 1) index += 1;
			return steps[index];
		}
	};
}
