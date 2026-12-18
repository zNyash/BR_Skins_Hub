<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { parseHue } from "@brskins/ui/hue";
	import { cn } from "@brskins/ui/utils";
	import { Icon } from "@brskins/ui/icon";
	import { Badge } from "@brskins/ui/primitives/badge";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import * as Popover from "@brskins/ui/primitives/popover";
	import * as Tabs from "@brskins/ui/primitives/tabs";
	import { contrastReport } from "$lib/theme/contrast";
	import { declarationsToStyle, themeDeclarations } from "$lib/theme/emit";
	import { LAYER_NAMES, type Theme } from "$lib/theme/model";
	import ContrastList from "$comp/theme/contrast-list.svelte";
	import HueStrip from "$comp/theme/hue-strip.svelte";

	let { theme, hue = $bindable(250) }: { theme: Theme; hue?: number } = $props();

	const TRACK = `linear-gradient(to right, ${[0, 60, 120, 180, 240, 300, 360]
		.map((h) => `oklch(72% 0.14 ${h})`)
		.join(", ")})`;

	let wrapperEl = $state<HTMLElement>();
	// Phones only: the preview sits above the controls there, so it can fold away.
	let open = $state(true);
	let tab = $state("about");

	// Every theme variable is declared on the wrapper, aliases included: `--card: var(--layer-1)`
	// resolves where it's declared, so leaving it to :root would show the site's layer-1.
	const style = $derived(`${declarationsToStyle(themeDeclarations(theme))}; --hue: ${hue}`);
	const contrast = $derived(contrastReport(theme, hue));

	function fromNumber(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const next = parseHue(input.value);
		input.value = String(next ?? hue);
		if (next !== null) hue = next;
	}
</script>

<!-- The card, toolbar and contrast list keep the site's colors, so a draft that hides its own
     text can't hide the warnings about it. Only the inner scope reads the draft. -->
<section
	aria-label={t("dashboard.theme.preview")}
	class="@container flex flex-col gap-3 rounded-xl bg-background p-3 text-body text-foreground shadow-[0_0_0_1px_var(--layer-3)] min-[900px]:gap-4 min-[900px]:p-4"
>
	<div class="flex flex-wrap items-center gap-3">
		<!-- Phones: the title is the fold toggle. Desktop: plain title. -->
		<button
			type="button"
			class="-m-3 flex min-h-11 flex-1 items-center gap-2 rounded-xl p-3 text-left text-body-strong focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-color min-[900px]:hidden"
			aria-expanded={open}
			onclick={() => (open = !open)}
		>
			<span class="flex-1">{t("dashboard.theme.preview")}</span>
			<span class="flex items-center gap-2 text-caption text-text-muted">
				<span class="size-3 rounded-full" style:background="oklch(72% 0.14 {hue})"></span>
				{t("dashboard.theme.preview_hue", { hue: String(hue) })}
			</span>
			<Icon
				name="chevron-down"
				class={cn(
					"size-4 text-text-muted transition-transform duration-fast",
					open && "rotate-180"
				)}
			/>
		</button>
		<span class="hidden items-center gap-3 min-[900px]:flex">
			<span class="font-semibold">{t("dashboard.theme.preview")}</span>
			<span class="text-caption text-text-muted">{t("dashboard.theme.draft_theme")}</span>
		</span>
		<span class="hidden flex-1 min-[900px]:block"></span>
		<label
			class={cn(
				"flex w-full items-center gap-3 text-caption text-text-muted min-[900px]:w-auto",
				!open && "max-[899px]:hidden"
			)}
		>
			<span class="hidden min-[900px]:inline">{t("dashboard.theme.page_hue")}</span>
			<input
				type="range"
				min="0"
				max="360"
				step="1"
				aria-label={t("dashboard.theme.preview_hue_label")}
				bind:value={hue}
				class="h-2 min-w-0 flex-1 cursor-pointer appearance-none rounded-full accent-accent-color min-[900px]:w-48 min-[900px]:flex-none"
				style:background={TRACK}
			/>
			<Input
				type="number"
				min="0"
				max="360"
				aria-label={t("dashboard.theme.preview_hue_value")}
				class="h-11 w-20 bg-layer-2 min-[900px]:h-8 min-[900px]:w-16"
				value={hue}
				onchange={fromNumber}
			/>
		</label>
	</div>

	<div class={cn("flex flex-col gap-3 min-[900px]:gap-4", !open && "max-[899px]:hidden")}>
		<div
			bind:this={wrapperEl}
			data-testid="preview-scope"
			class="flex flex-col gap-3 bg-background text-foreground min-[900px]:gap-4"
			{style}
		>
			<!-- Layer staircase -->
			<div class="grid grid-cols-7 overflow-hidden rounded-md @min-[480px]:rounded-lg">
				{#each LAYER_NAMES as name, i (name)}
					<div
						class={cn(
							"h-10 text-caption @min-[480px]:h-auto @min-[480px]:px-2 @min-[480px]:pt-8 @min-[480px]:pb-2",
							i >= 5 ? "text-text" : "text-text-muted"
						)}
						style:background="var(--{name})"
					>
						<span class="sr-only @min-[480px]:not-sr-only">{name}</span>
					</div>
				{/each}
			</div>

			<div class="grid gap-4 @min-[600px]:grid-cols-2">
				<div
					data-testid="sample-card"
					class="flex flex-col gap-2 rounded-lg bg-card p-3 min-[900px]:gap-3 min-[900px]:p-4"
				>
					<span class="text-card-title text-accent-color">whitecat</span>
					<span class="hidden min-[900px]:inline">{t("dashboard.theme.sample.bio")}</span>
					<span class="text-caption text-text-muted">{t("dashboard.theme.sample.joined")}</span>
					<label class="hidden flex-col gap-1 text-label min-[900px]:flex">
						{t("dashboard.theme.sample.display_name")}
						<Input value="whitecat" class="bg-layer-2" />
					</label>
					<div class="flex flex-wrap gap-2">
						<Button>{t("common.save")}</Button>
						<Button variant="secondary">{t("common.cancel")}</Button>
						<Button variant="ghost" class="hidden min-[900px]:inline-flex"
							>{t("dashboard.theme.sample.ghost")}</Button
						>
						<Button variant="destructive" class="hidden min-[900px]:inline-flex"
							>{t("dashboard.delete")}</Button
						>
						<Button variant="link" class="hidden min-[900px]:inline-flex"
							>{t("dashboard.theme.sample.link")}</Button
						>
					</div>
				</div>

				<div class="hidden flex-col gap-3 min-[900px]:flex">
					<Tabs.Root bind:value={tab}>
						<Tabs.List variant="line" aria-label={t("dashboard.theme.sample.tabs")}>
							<Tabs.Trigger value="about">{t("public.profile.tab.about")}</Tabs.Trigger>
							<Tabs.Trigger value="setup">{t("public.profile.tab.setup")}</Tabs.Trigger>
							<Tabs.Trigger value="settings">{t("profile.tab.settings")}</Tabs.Trigger>
						</Tabs.List>
					</Tabs.Root>
					<div class="flex flex-col gap-1">
						<div class="flex items-center gap-3 rounded-md bg-layer-2 p-2">
							<span class="size-8 rounded-md bg-layer-4"></span>
							<span class="flex-1 text-body-strong">Modular Skin</span>
							<span class="text-caption text-text-muted">{t("dashboard.theme.sample.hover")}</span>
						</div>
						<div class="flex items-center gap-3 rounded-md p-2">
							<span class="size-8 rounded-md bg-layer-3"></span>
							<span class="flex-1 text-body-strong">Rafis Blue</span>
							<span class="text-caption text-text-muted"
								>{t("dashboard.players_count", { count: 12 })}</span
							>
						</div>
					</div>
					<Popover.Root>
						<Popover.Trigger>
							{#snippet child({ props })}
								<Button {...props} variant="secondary" class="self-start"
									>{t("dashboard.theme.sample.open_popover")}</Button
								>
							{/snippet}
						</Popover.Trigger>
						<!-- Portaled into the wrapper, so it still reads the draft variables. -->
						<Popover.Content portalProps={{ to: wrapperEl }}>
							<span class="font-semibold">{t("dashboard.theme.sample.popover")}</span>
							<span class="text-caption text-text-muted">
								{t("dashboard.theme.sample.popover_text")}
							</span>
						</Popover.Content>
					</Popover.Root>
				</div>
			</div>

			<div class="hidden flex-wrap items-center gap-3 min-[900px]:flex">
				<!-- A static stand-in for a toast, with the Toaster's own colors (sonner primitive). -->
				<div class="flex items-center gap-2 rounded-md bg-layer-2 p-4 text-text shadow-float">
					<Icon name="circle-check" class="size-4 text-success" />
					{t("profile.saved")}
				</div>
				<Badge variant="success" class="rounded-xs">success</Badge>
				<Badge variant="warning" class="rounded-xs">warning</Badge>
				<Badge class="rounded-xs bg-error text-on-error">error</Badge>
				<Badge variant="soft" class="bg-layer-3 text-text">chip</Badge>
			</div>

			<HueStrip {theme} />
		</div>

		<ContrastList rows={contrast} />
	</div>
</section>
