<script lang="ts">
	let { class: className, ...props } = $props();
</script>

<span class={className} {...props}>
	<svg
		class="size-full"
		width="16"
		height="12"
		viewBox="0 0 16 12"
		fill="none"
		aria-hidden="true"
		xmlns="http://www.w3.org/2000/svg"
	>
		<rect width="16" height="12" rx="2" fill="oklch(0.6 0.09 150)" />
		<path d="M8 1.5 14 6 8 10.5 2 6Z" fill="oklch(0.82 0.09 95)" />
		<circle cx="8" cy="6" r="2.5" fill="oklch(0.5 0.08 265)" />
	</svg>
</span>
