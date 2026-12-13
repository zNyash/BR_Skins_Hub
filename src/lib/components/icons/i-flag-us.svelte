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
		<defs>
			<clipPath id="flag-us-clip">
				<rect width="16" height="12" rx="2" />
			</clipPath>
		</defs>
		<g clip-path="url(#flag-us-clip)">
			<rect width="16" height="12" fill="oklch(0.9 0.01 265)" />
			<rect y="2" width="16" height="2" fill="oklch(0.62 0.09 25)" />
			<rect y="6" width="16" height="2" fill="oklch(0.62 0.09 25)" />
			<rect y="10" width="16" height="2" fill="oklch(0.62 0.09 25)" />
			<rect width="7" height="6" fill="oklch(0.5 0.08 265)" />
		</g>
	</svg>
</span>
