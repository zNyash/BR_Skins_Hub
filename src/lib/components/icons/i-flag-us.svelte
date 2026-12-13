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
			<rect width="16" height="12" fill="var(--layer-4)" />
			<rect y="2" width="16" height="2" fill="var(--text-muted)" />
			<rect y="6" width="16" height="2" fill="var(--text-muted)" />
			<rect y="10" width="16" height="2" fill="var(--text-muted)" />
			<rect width="7" height="6" fill="var(--accent-color)" />
		</g>
	</svg>
</span>
