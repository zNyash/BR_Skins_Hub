/**
 * When the collapsed rail grows: after the pointer rests on it (`move`), not on a quick pass,
 * and folds back a moment after it leaves. Focus opens and closes at once; `hold` keeps it open
 * (the profile menu is open).
 */
export class HoverIntent {
	#open = false;
	#inside = false;
	#held = false;
	#focused = false;
	#timer: ReturnType<typeof setTimeout> | undefined;

	constructor(
		private onChange: (open: boolean) => void,
		private delays = { open: 120, close: 200 }
	) {}

	get open() {
		return this.#open;
	}

	move() {
		this.#inside = true;
		if (this.#open) return this.#clear();
		if (this.#timer === undefined) this.#later(true, this.delays.open);
	}

	leave() {
		this.#inside = false;
		this.#clear();
		if (this.#open && !this.#held && !this.#focused) this.#later(false, this.delays.close);
	}

	hold(on: boolean) {
		this.#held = on;
		if (on) this.#clear();
		else if (!this.#inside && !this.#focused) this.#later(false, this.delays.close);
	}

	focus(inside: boolean) {
		this.#focused = inside;
		this.#clear();
		if (inside) this.#set(true);
		else if (!this.#held && !this.#inside) this.#set(false);
	}

	/** Opens at once (a tap or click on a collapsed group); leaving still folds it. */
	grow() {
		this.#clear();
		this.#set(true);
	}

	reset() {
		this.#clear();
		this.#inside = this.#held = this.#focused = false;
		this.#set(false);
	}

	#later(open: boolean, ms: number) {
		this.#clear();
		this.#timer = setTimeout(() => {
			this.#timer = undefined;
			this.#set(open);
		}, ms);
	}

	#clear() {
		clearTimeout(this.#timer);
		this.#timer = undefined;
	}

	#set(open: boolean) {
		if (open === this.#open) return;
		this.#open = open;
		this.onChange(open);
	}
}
