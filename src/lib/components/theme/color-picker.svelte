<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { fmtC, fmtH, formatOklch } from "$lib/theme/color";
	import type { Color } from "$lib/theme/model";
	import {
		clampToGamut,
		colorFromCss,
		isOutOfGamut,
		toExact,
		toFollow,
		withAbsolute,
		type Absolute
	} from "$lib/theme/picker";
	import { colorAt, swatchCss } from "$lib/theme/resolve";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import { Switch } from "@brskins/ui/primitives/switch";
	import ColorSquare from "./color-square.svelte";
	import ColorTrack from "./color-track.svelte";

	type Phase = "move" | "end";

	let {
		name,
		value,
		before,
		pageHue,
		scaled,
		swatches,
		onchange,
		onclose,
		matchAccent,
		backToCurve
	}: {
		name: string;
		value: Color;
		/** The color when the picker opened. */
		before: Color;
		pageHue: number;
		/** Intensity applies to this color (layers and text). */
		scaled: boolean;
		swatches: { name: string; color: Color }[];
		onchange: (next: Color, phase: Phase) => void;
		onclose: () => void;
		/** Status colors: while on, only the hue is theirs. */
		matchAccent?: { on: boolean; onchange: (on: boolean) => void };
		/** A layer set by hand while the layers follow the curve. */
		backToCurve?: () => void;
	} = $props();

	const abs = $derived(colorAt(value, pageHue));
	const matched = $derived(matchAccent?.on ?? false);

	function set(patch: Partial<Absolute>, phase: Phase, clamp = true) {
		const next = { ...abs, ...patch };
		const fit = clamp ? clampToGamut(next) : next;
		onchange(withAbsolute(value, fit, pageHue), phase);
	}

	// -- Fields: applied on Enter or blur, as one step.

	const offsetText = (h: number) => `${h >= 0 ? "+" : ""}${Math.round(h)}°`;
	const hueText = $derived(value.follow ? offsetText(value.h) : `${Math.round(value.h)}°`);

	function numberField(
		event: Event & { currentTarget: HTMLInputElement },
		apply: (n: number) => void
	) {
		const n = parseFloat(event.currentTarget.value.replace(",", "."));
		if (Number.isFinite(n)) apply(n);
		else event.currentTarget.value = event.currentTarget.defaultValue;
	}

	const setL = (n: number) => set({ l: Math.min(100, Math.max(0, n)) }, "end", false);
	const setC = (n: number) => set({ c: Math.min(0.4, Math.max(0, n)) }, "end", false);
	const setAlpha = (n: number) => set({ alpha: Math.min(100, Math.max(0, n)) / 100 }, "end", false);
	function setHue(n: number) {
		// A following color's field is its offset from the page hue.
		if (value.follow) onchange({ ...value, h: ((((n + 180) % 360) + 360) % 360) - 180 }, "end");
		else set({ h: n }, "end", false);
	}

	// -- The CSS box: any CSS color, which makes the color exact.

	const cssText = $derived(formatOklch(abs.l, abs.c, fmtH(abs.h), abs.alpha));
	let cssError = $state(false);

	function applyCss(event: Event & { currentTarget: HTMLInputElement }) {
		const text = event.currentTarget.value.trim();
		if (text === cssText) return;
		const color = colorFromCss(text);
		cssError = color === null;
		if (color) onchange(color, "end");
	}

	function setFollow(on: boolean) {
		onchange(on ? toFollow(value, pageHue) : toExact(value, pageHue), "end");
	}

	const followText = $derived(
		value.follow
			? scaled
				? t("theme.picker.follow_scaled")
				: t("theme.picker.follow_hue")
			: t("theme.picker.exact_text")
	);
</script>

<div class="flex w-full flex-col gap-3">
	<div class="flex items-center gap-2">
		<span
			class="flex h-6 w-10 shrink-0 overflow-hidden rounded-sm shadow-[inset_0_0_0_1px_var(--layer-4)]"
			title={t("theme.picker.before_now")}
			aria-hidden="true"
		>
			<span class="flex-1" style:background={swatchCss(before, pageHue)}></span>
			<span class="flex-1" style:background={swatchCss(value, pageHue)}></span>
		</span>
		<span class="min-w-0 flex-1 truncate text-body-strong">{name}</span>
		{#if backToCurve}
			<Button variant="ghost" size="sm" class="h-8 hover:bg-layer-3" onclick={backToCurve}>
				{t("theme.picker.back_to_curve")}
			</Button>
		{/if}
		<Button
			variant="ghost"
			size="icon"
			class="size-8 hover:bg-layer-3"
			aria-label={t("common.close")}
			onclick={onclose}
		>
			<Icon name="x" class="size-4" />
		</Button>
	</div>

	{#if matchAccent}
		<label class="flex items-center justify-between gap-3 rounded-md bg-layer-3 p-2">
			<span class="flex flex-col">
				<span class="text-body-strong">{t("theme.picker.match_accent")}</span>
				<span class="text-caption text-text-muted">{t("theme.picker.match_accent_text")}</span>
			</span>
			<Switch checked={matchAccent.on} onCheckedChange={matchAccent.onchange} />
		</label>
	{/if}

	{#if matched}
		<ColorTrack
			kind="h"
			color={abs}
			label={t("common.hue")}
			onchange={(h, phase) => set({ h }, phase)}
		/>
	{:else}
		<div class="flex flex-col gap-1">
			<ColorSquare
				l={abs.l}
				c={abs.c}
				h={abs.h}
				label={t("theme.picker.square", { name })}
				onchange={(next, phase) => set(next, phase, false)}
			/>
			<span class="text-caption text-text-muted">
				{isOutOfGamut(value, pageHue)
					? t("theme.picker.out_of_gamut")
					: t("theme.picker.gamut_note")}
			</span>
		</div>

		{#snippet row(
			kind: "l" | "c" | "h" | "alpha",
			letter: string,
			label: string,
			text: string,
			apply: (n: number) => void
		)}
			<div class="flex items-center gap-2">
				<span class="w-3 text-caption text-text-muted" aria-hidden="true">{letter}</span>
				<ColorTrack
					{kind}
					color={abs}
					{label}
					onchange={(n, phase) => set({ [kind]: n }, phase, kind !== "alpha")}
				/>
				{#key text}
					<Input
						aria-label={label}
						value={text}
						class="h-8 w-16 shrink-0 bg-layer-3 px-2 text-right text-caption tabular-nums"
						onchange={(event) => numberField(event, apply)}
						onkeydown={(event) => event.key === "Enter" && event.currentTarget.blur()}
					/>
				{/key}
			</div>
		{/snippet}
		{@render row("l", "L", t("theme.picker.lightness"), `${Number(abs.l.toFixed(1))}`, setL)}
		{@render row("c", "C", t("theme.picker.chroma"), fmtC(abs.c), setC)}
		{@render row("h", "H", t("common.hue"), hueText, setHue)}
		{@render row(
			"alpha",
			"α",
			t("theme.picker.alpha"),
			`${Math.round(abs.alpha * 100)}%`,
			setAlpha
		)}

		{#if swatches.length}
			<div class="flex flex-col gap-1">
				<span class="text-caption text-text-muted">{t("theme.picker.from_theme")}</span>
				<div class="flex flex-wrap gap-1">
					{#each swatches as swatch (swatch.name)}
						<button
							type="button"
							class="size-6 rounded-sm shadow-[inset_0_0_0_1px_var(--layer-4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-color"
							style:background={swatchCss(swatch.color, pageHue)}
							title={swatch.name}
							aria-label={swatch.name}
							onclick={() => onchange(swatch.color, "end")}
						></button>
					{/each}
				</div>
			</div>
		{/if}

		<div class="flex flex-col gap-1">
			{#key cssText}
				<Input
					aria-label={t("theme.picker.css")}
					aria-invalid={cssError || undefined}
					value={cssText}
					spellcheck={false}
					class="h-8 bg-layer-3 px-2 font-mono text-caption"
					oninput={() => (cssError = false)}
					onchange={applyCss}
					onkeydown={(event) => event.key === "Enter" && event.currentTarget.blur()}
				/>
			{/key}
			{#if cssError}
				<span class="text-caption text-error">{t("theme.invalid_color")}</span>
			{/if}
		</div>

		<label class="flex items-center justify-between gap-3 rounded-md bg-layer-3 p-2">
			<span class="flex min-w-0 flex-col">
				<span class="flex items-center gap-2 text-body-strong">
					<Icon name={value.follow ? "link" : "unlink"} class="size-4 shrink-0" />
					{value.follow ? t("theme.picker.follow") : t("theme.picker.exact")}
				</span>
				<span class="text-caption text-text-muted">{followText}</span>
			</span>
			<Switch
				aria-label={t("theme.picker.follow")}
				checked={value.follow}
				onCheckedChange={setFollow}
			/>
		</label>
	{/if}
</div>
