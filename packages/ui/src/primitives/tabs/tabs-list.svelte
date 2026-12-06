<script lang="ts" module>
	import { type VariantProps } from "tailwind-variants";
	import { tv } from "@brskins/ui/utils";

	export const tabsListVariants = tv({
		base: "group/tabs-list text-text-muted inline-flex w-fit items-center justify-center group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col",
		variants: {
			variant: {
				default: "cn-tabs-list-variant-default gap-1 rounded-lg bg-layer-2 p-1",
				line: "cn-tabs-list-variant-line relative gap-4 rounded-none bg-transparent p-0"
			}
		},
		defaultVariants: {
			variant: "default"
		}
	});

	export type TabsListVariant = VariantProps<typeof tabsListVariants>["variant"];
</script>

<script lang="ts">
	import { Tabs as TabsPrimitive } from "bits-ui";
	import { cn } from "@brskins/ui/utils";

	let {
		ref = $bindable(null),
		variant = "default",
		class: className,
		children,
		...restProps
	}: TabsPrimitive.ListProps & {
		variant?: TabsListVariant;
	} = $props();

	// Line tabs share one underline that slides to the active tab, so a switch shows where you
	// went. Measured from the DOM: tabs can be reordered, renamed and wrap, so no fixed positions.
	let bar = $state<{ x: number; y: number; width: number } | null>(null);
	// The first placement (and one after a hidden tab bar reappears) jumps; later ones glide.
	let glide = $state(false);

	/** Where `el` sits inside `list` by layout: transforms (a reorder's flip) don't count. */
	function offsetIn(el: HTMLElement, list: HTMLElement) {
		let x = 0;
		let y = 0;
		let node: HTMLElement | null = el;
		while (node && node !== list) {
			x += node.offsetLeft;
			y += node.offsetTop;
			node = node.offsetParent as HTMLElement | null;
		}
		return { x, y };
	}

	$effect(() => {
		const list = ref;
		if (!list || variant !== "line") return;
		let alive = true;
		const measure = () => {
			if (!alive) return;
			const active = list.querySelector<HTMLElement>("[data-slot=tabs-trigger][data-state=active]");
			if (!active) {
				bar = null;
				glide = false;
				return;
			}
			const { x, y } = offsetIn(active, list);
			// Under the active tab's own row, so it follows when the tabs wrap onto two lines.
			bar = { x, y: y + active.offsetHeight - 2, width: active.offsetWidth };
			requestAnimationFrame(() => (glide = alive));
		};
		measure();
		// The web font can land after the first measure and widen the tabs.
		document.fonts?.ready.then(measure);
		const sizes = new ResizeObserver(measure);
		const watch = () => {
			sizes.disconnect();
			sizes.observe(list);
			for (const trigger of list.querySelectorAll("[data-slot=tabs-trigger]"))
				sizes.observe(trigger);
		};
		watch();
		// A tab switch, or tabs added/removed/moved (edit mode, reordering).
		const mutations = new MutationObserver(() => {
			watch();
			measure();
		});
		mutations.observe(list, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: ["data-state"]
		});
		return () => {
			alive = false;
			mutations.disconnect();
			sizes.disconnect();
		};
	});
</script>

<TabsPrimitive.List
	bind:ref
	data-slot="tabs-list"
	data-variant={variant}
	data-indicator={(variant === "line" && bar) || undefined}
	class={cn(tabsListVariants({ variant }), className)}
	{...restProps}
>
	{@render children?.()}
	{#if variant === "line" && bar}
		<!-- A 1px bar stretched with `scale` and moved with `translate`, so the slide stays on the
		     compositor instead of animating left/width. -->
		<span
			data-slot="tabs-indicator"
			aria-hidden="true"
			class="pointer-events-none absolute top-0 left-0 h-0.5 w-px origin-left bg-accent-color [view-transition-name:tabs-indicator] {glide
				? 'transition-[translate,scale] duration-slow ease-out motion-reduce:transition-none'
				: ''}"
			style:translate="{bar.x}px {bar.y}px"
			style:scale="{bar.width} 1"
		></span>
	{/if}
</TabsPrimitive.List>
