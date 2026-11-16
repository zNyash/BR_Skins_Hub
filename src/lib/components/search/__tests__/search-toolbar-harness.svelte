<script lang="ts">
	// Test-only: a SearchToolbar over three named items with an href (unless `noHref`), an `is:` enum,
	// a `tag:` text field, a date and a number.
	import { useListQuery } from "$lib/hooks/list-query.svelte";
	import type { ListConfig } from "$lib/search/types";
	import SearchToolbar from "../search-toolbar.svelte";

	type Item = { name: string; hidden: boolean; updated: number; downloads: number; tags: string[] };

	let {
		total,
		onPick,
		initial = "",
		noHref = false
	}: {
		total?: number;
		onPick?: (item: Item) => void;
		initial?: string;
		noHref?: boolean;
	} = $props();

	const items: Item[] = [
		{ name: "Alpha", hidden: false, updated: 0, downloads: 0, tags: ["anime-style"] },
		{ name: "Bravo", hidden: true, updated: 0, downloads: 0, tags: [] },
		{ name: "Charlie", hidden: false, updated: 0, downloads: 0, tags: ["anime"] }
	];

	// svelte-ignore state_referenced_locally
	const config: ListConfig<Item> = {
		keys: ["name"],
		fields: [
			{ key: "updated", kind: "date", get: (i) => i.updated },
			{ key: "downloads", kind: "number", get: (i) => i.downloads },
			{ key: "tag", kind: "text", get: (i) => i.tags },
			{
				key: "is",
				kind: "enum",
				values: [{ value: "hidden", label: "Hidden", test: (i) => i.hidden }]
			}
		],
		sorts: [
			{ key: "name", label: "Name", dir: "asc", compare: (a, b) => a.name.localeCompare(b.name) }
		],
		defaultSort: "name",
		href: noHref ? undefined : (i) => `/items/${i.name}`,
		label: (i) => i.name
	};

	// svelte-ignore state_referenced_locally
	const query = $state({ value: initial });
	const list = useListQuery(() => items, config, query);
</script>

<SearchToolbar {list} {total} {onPick} placeholder="Search items" />
<!-- Changes the query from outside, like ?q= on load or a dashboard chip tap. -->
<button
	type="button"
	onmousedown={(e) => e.preventDefault()}
	onclick={() => (query.value = "is:hidden")}>Set from outside</button
>
