<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { CurveEditor } from "@brskins/ui/curve-editor";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import type { Bezier, Theme } from "$lib/theme/model";
	import NumberInput from "./number-input.svelte";

	let { motion = $bindable() }: { motion: Theme["motion"] } = $props();

	// Long enough to see the curve's shape; the real durations are played below.
	const CURVE_DEMO_MS = 800;

	const EASES = [
		{ key: "easeOut", label: "--ease-out", sample: "dashboard.theme.sample.chip" },
		{ key: "easeDrawer", label: "--ease-drawer", sample: "dashboard.theme.sample.drawer" }
	] as const;

	const DURATIONS = [
		{ key: "fast", use: "dashboard.theme.use.fast" },
		{ key: "base", use: "dashboard.theme.use.base" },
		{ key: "slow", use: "dashboard.theme.use.slow" }
	] as const;

	type Track = { at: boolean; ms: number; curve: Bezier };
	// Each Play sends the bar to the other end of its track with the draft's timing.
	let tracks = $state<Record<string, Track>>({
		easeOut: { at: false, ms: CURVE_DEMO_MS, curve: [0, 0, 1, 1] },
		easeDrawer: { at: false, ms: CURVE_DEMO_MS, curve: [0, 0, 1, 1] },
		durations: { at: false, ms: 0, curve: [0, 0, 1, 1] }
	});

	function play(track: string, ms: number, curve: Bezier) {
		const current = tracks[track];
		tracks[track] = { at: !current.at, ms, curve: [...curve] as Bezier };
	}

	const bezierCss = (b: Bezier) => `cubic-bezier(${b.join(", ")})`;
</script>

{#snippet bar(track: Track, caption: string)}
	<div class="@container relative h-10 overflow-hidden rounded-sm bg-layer-2">
		<span class="absolute top-3 right-2 text-caption text-text-muted">{caption}</span>
		<span
			class="absolute top-2 left-2 h-6 w-20 rounded-sm bg-accent-color transition-transform motion-reduce:transition-none"
			style:transform={track.at ? "translateX(calc(100cqw - 100% - 16px))" : "none"}
			style:transition-duration="{track.ms}ms"
			style:transition-timing-function={bezierCss(track.curve)}
		></span>
	</div>
{/snippet}

{#each EASES as ease (ease.key)}
	<div class="flex flex-col gap-2">
		<div class="flex items-center justify-between gap-2">
			<span class="font-mono text-body-strong">{ease.label}</span>
			<Button
				variant="secondary"
				size="sm"
				class="h-11 min-[900px]:h-8"
				aria-label={t("dashboard.theme.play_name", { name: ease.label })}
				onclick={() => play(ease.key, CURVE_DEMO_MS, motion[ease.key])}
			>
				<Icon name="play" class="size-4" />
				{t("dashboard.theme.play")}
			</Button>
		</div>
		<CurveEditor
			bind:value={motion[ease.key]}
			label={t("dashboard.theme.curve_label", { label: ease.label })}
			startLabel={t("dashboard.theme.start_handle")}
			endLabel={t("dashboard.theme.end_handle")}
			yRange={[-0.5, 1.5]}
			class="flex-wrap"
		/>
		{@render bar(tracks[ease.key], t(ease.sample))}
	</div>
{/each}

<div class="flex flex-col gap-2">
	<span class="text-body-strong">{t("dashboard.theme.durations")}</span>
	{#each DURATIONS as duration (duration.key)}
		<div class="flex items-center gap-3">
			<span class="min-w-0 flex-1">{duration.key}</span>
			<span class="hidden text-caption text-text-muted min-[400px]:inline">{t(duration.use)}</span>
			<label class="flex items-center gap-2 text-caption text-text-muted">
				<NumberInput
					bind:value={motion.durations[duration.key]}
					label={t("dashboard.theme.duration_ms", { name: duration.key })}
					min={0}
					max={2000}
					step={10}
					class="w-20"
				/>
				ms
			</label>
			<Button
				variant="secondary"
				size="icon"
				class="min-[900px]:size-8"
				aria-label={t("dashboard.theme.play_name", { name: duration.key })}
				onclick={() => play("durations", motion.durations[duration.key], motion.easeOut)}
			>
				<Icon name="play" class="size-4" />
			</Button>
		</div>
	{/each}
	{@render bar(tracks.durations, t("dashboard.theme.with_ease_out"))}
</div>
