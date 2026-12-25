import type { Attachment } from "svelte/attachments";

/** `Nyash [BR]` → `nyash-br-theme.json`. */
export function themeFileName(name: string): string {
	const slug = name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
	return `${slug || "my"}-theme.json`;
}

export function downloadJson(filename: string, text: string) {
	const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	link.click();
	// Revoked a tick later: some browsers start the download only after click() returns.
	setTimeout(() => URL.revokeObjectURL(url));
}

/** Opens the system file picker; `ontext` gets the chosen file's text. Cancelling does nothing. */
export function pickJsonFile(ontext: (text: string) => void, onerror: (message: string) => void) {
	const input = document.createElement("input");
	input.type = "file";
	input.accept = ".json,application/json";
	input.onchange = () => {
		const file = input.files?.[0];
		if (file) file.text().then(ontext, (e: Error) => onerror(e.message));
	};
	input.click();
}

const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files") ?? false;

/** Takes a file dropped on the element; `data-dropping` is set while one is dragged over it. */
export function fileDrop(
	ontext: (text: string) => void,
	onerror: (message: string) => void
): Attachment<HTMLElement> {
	return (node) => {
		const over = (event: DragEvent) => {
			if (!hasFiles(event)) return;
			event.preventDefault();
			event.dataTransfer!.dropEffect = "copy";
			node.dataset.dropping = "";
		};
		const leave = (event: DragEvent) => {
			if (!node.contains(event.relatedTarget as Node | null)) delete node.dataset.dropping;
		};
		const drop = (event: DragEvent) => {
			if (!hasFiles(event)) return;
			event.preventDefault();
			delete node.dataset.dropping;
			const file = event.dataTransfer!.files[0];
			if (file) file.text().then(ontext, (e: Error) => onerror(e.message));
		};
		node.addEventListener("dragover", over);
		node.addEventListener("dragleave", leave);
		node.addEventListener("drop", drop);
		return () => {
			node.removeEventListener("dragover", over);
			node.removeEventListener("dragleave", leave);
			node.removeEventListener("drop", drop);
		};
	};
}
