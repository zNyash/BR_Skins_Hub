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
		<rect width="16" height="12" rx="2" fill="var(--layer-4)" />
		<path d="M8 1.5 14 6 8 10.5 2 6Z" fill="var(--text-muted)" />
		<circle cx="8" cy="6" r="2.5" fill="var(--accent-color)" />
	</svg>
</span>
