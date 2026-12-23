<script lang="ts">
	import { MediaQuery } from "svelte/reactivity";
	import { autocompletion, completionKeymap } from "@codemirror/autocomplete";
	import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
	import { indentUnit } from "@codemirror/language";
	import { Compartment, EditorState } from "@codemirror/state";
	import { EditorView, drawSelection, keymap } from "@codemirror/view";
	import { onMount } from "svelte";
	import { toast } from "svelte-sonner";
	import { PersistedState } from "runed";
	import BioContent from "$comp/bio-content.svelte";
	import { request } from "$lib/api";
	import { bioCompletions, iconOption } from "$lib/bio/editor/complete";
	import { enterBetweenTags } from "$lib/bio/editor/enter";
	import { bbcode, bbcodeHighlight } from "$lib/bio/editor/language";
	import {
		dampTo,
		glideAt,
		GLIDE_MS,
		mapScroll,
		shouldGlide,
		type ScrollPoint
	} from "$lib/bio/editor/scroll";
	import { useVimCommands } from "$lib/bio/editor/vim";
	import { formatBio } from "$lib/bio/format";
	import { OSU_ICONS } from "$lib/bio/osu-icons";
	import { renderBio } from "$lib/bio/render";
	import { fmtNumber, t } from "$lib/i18n/t.svelte";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import { loadLucide, lucide } from "@brskins/ui/lucide-icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Switch } from "@brskins/ui/primitives/switch";
	import * as ToggleGroup from "@brskins/ui/primitives/toggle-group";
	import { errorMessage } from "../save-profile";
	import BioHelp from "./bio-help.svelte";
	import BioIconPicker from "./bio-icon-picker.svelte";

	let {
		value = $bindable(),
		max,
		label,
		onSave,
		onDiscard
	}: {
		value: string;
		max: number;
		label: string;
		/** Vim's :w, :q, :wq, :x: what the Save button does. */
		onSave?: () => void;
		/** Vim's :q!: drop the edits and leave Edit mode. */
		onDiscard?: () => void;
	} = $props();

	let host: HTMLDivElement;
	let previewEl: HTMLDivElement;
	let view: EditorView | undefined = $state();
	/** The text the editor last wrote into `value`, so a change coming back from it isn't replayed. */
	let fromEditor = value;
	const vimMode = new Compartment();
	const vimOn = new PersistedState("bio-editor-vim", false);
	/** Format after a paste or an Insert from Formatting help. */
	const autoFormat = new PersistedState("bio-editor-autoformat", true);
	let pane = $state<"write" | "preview">("write");
	let importing = $state(false);

	// The preview catches up once typing pauses, so a long page stays smooth to type in.
	let previewText = $state(value);
	$effect(() => {
		const text = value;
		const id = setTimeout(() => (previewText = text), 150);
		return () => clearTimeout(id);
	});
	const html = $derived(
		renderBio(previewText, { icon: (name) => lucide.icons[name], t, sourceMap: true })
	);
	const iconData = (name: string) => lucide.icons[name] ?? OSU_ICONS[name];

	const theme = EditorView.theme({
		"&": {
			minHeight: "16rem",
			maxHeight: "70vh",
			borderRadius: "var(--radius-md, 0.5rem)",
			backgroundColor: "var(--layer-1)",
			color: "var(--text)"
		},
		"&.cm-focused": { outline: "2px solid var(--accent-color)", outlineOffset: "2px" },
		".cm-scroller": {
			overflow: "auto",
			fontFamily: "var(--font-mono, ui-monospace, monospace)",
			fontSize: "0.875rem",
			lineHeight: "1.5rem"
		},
		".cm-content": { padding: "12px 0", caretColor: "var(--text)" },
		".cm-line": { padding: "0 12px" },
		".cm-cursor": { borderLeftColor: "var(--text)" },
		// CodeMirror draws the selection (Vim's visual mode needs it); the site's own ::selection
		// colors would leave dark text with no highlight.
		".cm-selectionLayer .cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground":
			{ backgroundColor: "oklch(from var(--accent-color) l c h / 0.35)" },
		".cm-content ::selection, .cm-content::selection": {
			color: "currentcolor",
			backgroundColor: "transparent"
		},
		".cm-panels": { backgroundColor: "var(--layer-2)", color: "var(--text)" },
		".cm-tooltip": {
			border: "none",
			borderRadius: "0.5rem",
			backgroundColor: "var(--layer-3)",
			color: "var(--text)",
			overflow: "hidden"
		},
		".cm-tooltip-autocomplete > ul": { fontFamily: "inherit", maxHeight: "16rem" },
		".cm-tooltip-autocomplete > ul > li": {
			display: "flex",
			alignItems: "center",
			gap: "8px",
			padding: "4px 8px"
		},
		".cm-tooltip-autocomplete > ul > li[aria-selected]": {
			backgroundColor: "var(--layer-5)",
			color: "var(--text)"
		},
		".cm-completionLabel": { fontFamily: "var(--font-mono, ui-monospace, monospace)" },
		".cm-completionDetail": {
			marginLeft: "auto",
			paddingLeft: "12px",
			fontStyle: "normal",
			color: "var(--text-muted)",
			maxWidth: "18rem",
			overflow: "hidden",
			textOverflow: "ellipsis",
			whiteSpace: "nowrap"
		},
		".cm-completionIcon": { display: "none" },
		".cm-completionInfo": {
			maxWidth: "22rem",
			padding: "12px",
			backgroundColor: "var(--layer-3)"
		},
		".bio-cm-info": { display: "flex", flexDirection: "column", gap: "8px", fontSize: "0.8125rem" },
		".bio-cm-info strong": { fontFamily: "var(--font-mono, ui-monospace, monospace)" },
		".bio-cm-info p": { margin: 0, color: "var(--text-muted)" },
		".bio-cm-info pre": {
			margin: 0,
			padding: "4px 8px",
			borderRadius: "0.25rem",
			backgroundColor: "var(--layer-4)",
			whiteSpace: "pre-wrap",
			fontFamily: "var(--font-mono, ui-monospace, monospace)",
			fontSize: "0.75rem"
		},
		".bio-cm-icon": { display: "inline-grid", placeItems: "center", width: "16px", height: "16px" },
		".bio-cm-icon svg": { width: "16px", height: "16px" },
		".bio-cm-icon img": { width: "16px", height: "12px", borderRadius: "2px" }
	});

	onMount(() => {
		loadLucide();
		view = new EditorView({
			parent: host,
			state: EditorState.create({
				doc: value,
				extensions: [
					vimMode.of([]),
					drawSelection(),
					history(),
					indentUnit.of("    "),
					keymap.of([
						{ key: "Shift-Alt-f", run: () => (format(), true) },
						enterBetweenTags,
						...completionKeymap,
						...defaultKeymap,
						...historyKeymap,
						indentWithTab
					]),
					bbcode,
					bbcodeHighlight,
					autocompletion({
						override: [bioCompletions({ lucide: () => lucide.names, icon: iconData, t })],
						addToOptions: [iconOption(iconData)],
						icons: false
					}),
					EditorView.lineWrapping,
					EditorView.contentAttributes.of({ "aria-label": label }),
					theme,
					EditorView.updateListener.of((update) => {
						// Lines drawn for the first time (after a far jump) replace estimated heights, which
						// moves where every tag sits: line the preview up again.
						if (update.heightChanged && leader === update.view.scrollDOM) {
							requestAnimationFrame(() => view && sync(view.scrollDOM, previewEl, true));
						}
						if (!update.docChanged) return;
						fromEditor = update.state.doc.toString();
						value = fromEditor;
						if (
							autoFormat.current &&
							update.transactions.some((tr) => tr.isUserEvent("input.paste"))
						) {
							queueMicrotask(format);
						}
					})
				]
			})
		});
		const scroller = view.scrollDOM;
		const onEditorScroll = () => sync(scroller, previewEl);
		const onPreviewScroll = () => sync(previewEl, scroller);
		scroller.addEventListener("scroll", onEditorScroll, { passive: true });
		previewEl.addEventListener("scroll", onPreviewScroll, { passive: true });
		return () => {
			scroller.removeEventListener("scroll", onEditorScroll);
			previewEl.removeEventListener("scroll", onPreviewScroll);
			view?.destroy();
			view = undefined;
		};
	});

	// The bar's Reset (or anything else) changed the text: put it in the editor.
	$effect(() => {
		const text = value;
		if (!view || text === fromEditor) return;
		fromEditor = text;
		view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
	});

	$effect(() => {
		const on = vimOn.current;
		const v = view;
		if (!v) return;
		if (!on) {
			v.dispatch({ effects: vimMode.reconfigure([]) });
			return;
		}
		let stop: (() => void) | undefined;
		let cancelled = false;
		import("@replit/codemirror-vim").then(({ vim, Vim }) => {
			if (cancelled || !vimOn.current || view !== v) return;
			v.dispatch({ effects: vimMode.reconfigure(vim()) });
			stop = useVimCommands(Vim, (action) => (action === "save" ? onSave?.() : onDiscard?.()));
		});
		return () => {
			cancelled = true;
			stop?.();
		};
	});

	/** Tidies the text (block tags on their own lines, indented), changing only the part that moved so
	 *  the cursor stays put. One undo step. */
	function format() {
		if (!view) return;
		const doc = view.state.doc.toString();
		const out = formatBio(doc);
		if (out === doc) return;
		let start = 0;
		while (start < doc.length && start < out.length && doc[start] === out[start]) start++;
		let endDoc = doc.length;
		let endOut = out.length;
		while (endDoc > start && endOut > start && doc[endDoc - 1] === out[endOut - 1]) {
			endDoc--;
			endOut--;
		}
		view.dispatch({
			changes: { from: start, to: endDoc, insert: out.slice(start, endOut) },
			userEvent: "input.format"
		});
	}

	// Scrolling one pane scrolls the other to the same point. The scroll we cause on the other pane
	// fires its own event; it's recognised by its position and ignored.
	const expected = new WeakMap<HTMLElement, number>();
	/** The pane being scrolled by hand; the other one follows it. */
	let leader: HTMLElement | null = null;
	function sync(from: HTMLElement, to: HTMLElement, again = false) {
		if (!again) {
			const mine = expected.get(from);
			if (mine !== undefined && Math.abs(from.scrollTop - mine) < 2) {
				expected.delete(from);
				return;
			}
			expected.delete(from);
			// Scrolling a pane by hand takes over from a glide running on it.
			glides.delete(from);
			follows.delete(from);
			leader = from;
		}
		if (!view || !to.clientHeight || !from.clientHeight) return;
		const editorToPreview = from === view.scrollDOM;
		const points = scrollPoints(view);
		const ends = {
			from: from.scrollHeight - from.clientHeight,
			to: to.scrollHeight - to.clientHeight
		};
		const top = mapScroll(
			from.scrollTop,
			editorToPreview ? points : points.map((p) => ({ from: p.to, to: p.from })),
			ends
		);
		moveTo(to, top);
	}

	const follows = new WeakMap<HTMLElement, { target: number }>();

	/** Eases `el` toward its target each frame; the target moves as the other pane keeps scrolling. */
	function startFollow(el: HTMLElement, top: number) {
		const follow = { target: top };
		follows.set(el, follow);
		let pos = el.scrollTop;
		let last = performance.now();
		const step = (now: number) => {
			if (follows.get(el) !== follow) return;
			pos = dampTo(pos, follow.target, now - last);
			last = now;
			setScroll(el, pos);
			if (pos !== follow.target) requestAnimationFrame(step);
			else follows.delete(el);
		};
		requestAnimationFrame(step);
	}

	const glides = new WeakMap<HTMLElement, { from: number; to: number; start: number }>();
	const reduceMotion = new MediaQuery("prefers-reduced-motion: reduce");

	function setScroll(el: HTMLElement, top: number) {
		expected.set(el, top);
		el.scrollTop = top;
	}

	function moveTo(el: HTMLElement, top: number) {
		const running = glides.get(el);
		// Mid-glide, a new position only moves where it lands, so it never restarts slow.
		if (running) {
			running.to = top;
			return;
		}
		if (reduceMotion.current) {
			if (Math.abs(el.scrollTop - top) >= 2) setScroll(el, top);
			return;
		}
		const follow = follows.get(el);
		if (follow && !shouldGlide(top - el.scrollTop, el.clientHeight)) {
			follow.target = top;
			return;
		}
		if (Math.abs(el.scrollTop - top) < 2) return;
		if (!shouldGlide(top - el.scrollTop, el.clientHeight)) {
			startFollow(el, top);
			return;
		}
		follows.delete(el);
		const glide = { from: el.scrollTop, to: top, start: performance.now() };
		glides.set(el, glide);
		const step = (now: number) => {
			if (glides.get(el) !== glide) return;
			const elapsed = now - glide.start;
			setScroll(el, glideAt(glide.from, glide.to, elapsed));
			if (elapsed < GLIDE_MS) requestAnimationFrame(step);
			else glides.delete(el);
		};
		requestAnimationFrame(step);
	}

	/** Each tag in the preview paired with its line in the editor, as scroll positions (editor → preview).
	 *  Tags inside a closed box aren't on screen, so they're left out. */
	function scrollPoints(v: EditorView): ScrollPoint[] {
		const scroller = v.scrollDOM;
		const docTop = v.documentTop - scroller.getBoundingClientRect().top + scroller.scrollTop;
		const previewTop = previewEl.getBoundingClientRect().top - previewEl.scrollTop;
		const length = v.state.doc.length;
		const points: ScrollPoint[] = [];
		for (const el of previewEl.querySelectorAll<HTMLElement>("[data-at]")) {
			// A closed box's body still reports where it would sit; only its title is on screen.
			const closed = el.parentElement?.closest("details:not([open])");
			if (closed && !closed.querySelector(":scope > summary")?.contains(el)) continue;
			const rects = el.getClientRects();
			if (rects.length === 0) continue;
			const at = Math.min(Number(el.dataset.at), length);
			points.push({ from: docTop + v.lineBlockAt(at).top, to: rects[0].top - previewTop });
		}
		return points;
	}
	/** Puts text at the cursor (over the selection) and focuses the editor. */
	function insert(text: string, tidy = false) {
		if (!view) return;
		const { from, to } = view.state.selection.main;
		view.dispatch({
			changes: { from, to, insert: text },
			selection: { anchor: from + text.length },
			scrollIntoView: true,
			userEvent: "input"
		});
		if (tidy && autoFormat.current) format();
		pane = "write";
		view.focus();
	}

	async function importFromOsu() {
		if (!view || importing) return;
		if (
			value.trim() &&
			!(await askConfirm({
				title: t("profile.bio_editor.import_confirm"),
				description: t("profile.bio_editor.import_confirm_body"),
				confirmLabel: t("profile.bio_editor.import_confirm_yes"),
				destructive: true
			}))
		) {
			return;
		}
		importing = true;
		try {
			const { raw } = await request<{ raw: string }>("/api/me/osu-page");
			// One change, so Ctrl+Z brings the old text back too.
			view?.dispatch({
				changes: { from: 0, to: view.state.doc.length, insert: raw },
				userEvent: "input"
			});
			toast.success(t("profile.bio_editor.imported"));
		} catch (err) {
			toast.error(errorMessage(err, t("profile.bio_editor.import_failed")));
		} finally {
			importing = false;
		}
	}
</script>

<div class="flex flex-col gap-3">
	<div class="flex flex-wrap items-center gap-1">
		<BioHelp onInsert={(text) => insert(text, true)} />
		<BioIconPicker onInsert={insert} />
		<Button variant="ghost" size="sm" disabled={importing} onclick={importFromOsu}>
			{#if importing}
				<Icon name="loader-circle" class="animate-spin" />
			{:else}
				<Icon name="download" />
			{/if}
			{t("profile.bio_editor.import")}
		</Button>
		<Button
			variant="ghost"
			size="sm"
			title={t("profile.bio_editor.format_hint")}
			onclick={() => {
				format();
				view?.focus();
			}}
		>
			<Icon name="wand-sparkles" />{t("profile.bio_editor.format")}
		</Button>
		<span
			class="ml-auto px-2 text-caption tabular-nums {value.length > max
				? 'text-error'
				: 'text-text-muted'}"
		>
			{fmtNumber(value.length)}/{fmtNumber(max)}
		</span>
		<label class="flex items-center gap-2 px-2 text-caption text-text-muted">
			<Switch bind:checked={autoFormat.current} size="sm" />
			{t("profile.bio_editor.auto_format")}
		</label>
		<label class="flex items-center gap-2 px-2 text-caption text-text-muted">
			<Switch bind:checked={vimOn.current} size="sm" />
			{t("profile.bio_editor.vim")}
		</label>
	</div>

	<ToggleGroup.Root
		type="single"
		bind:value={() => pane, (v) => v && (pane = v as "write" | "preview")}
		spacing={4}
		class="w-fit gap-1 rounded-md bg-layer-2 p-1 sm:hidden"
	>
		{#each ["write", "preview"] as const as option (option)}
			<ToggleGroup.Item
				value={option}
				class="h-9 px-4 text-body text-text-muted hover:bg-layer-3 hover:text-text data-[state=on]:bg-layer-4 data-[state=on]:text-body-strong data-[state=on]:text-text"
			>
				{t(`profile.bio_editor.${option}`)}
			</ToggleGroup.Item>
		{/each}
	</ToggleGroup.Root>

	<div class="grid gap-4 sm:grid-cols-2">
		<div bind:this={host} class="min-w-0 {pane === 'preview' ? 'max-sm:hidden' : ''}"></div>
		<div class="relative min-w-0 {pane === 'write' ? 'max-sm:hidden' : ''}">
			<div
				bind:this={previewEl}
				role="region"
				aria-label={t("profile.bio_editor.preview_label")}
				class="overflow-y-auto overscroll-contain rounded-md bg-layer-1 p-4 max-sm:max-h-[70vh] max-sm:min-h-64 sm:absolute sm:inset-0"
			>
				<BioContent {html} />
			</div>
		</div>
	</div>
</div>
