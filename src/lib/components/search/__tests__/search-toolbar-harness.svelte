<script lang="ts">
	import { useListQuery } from "$lib/hooks/list-query.svelte";
	import type { ListConfig } from "$lib/search/types";
	import type { TKey } from "$lib/i18n/dict";

	// Plain words stand in for keys: a missing key reads as itself.
	const k = (text: string) => text as TKey;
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
			{
				key: "updated",
				kind: "date",
				get: (i) => i.updated,
				description: k("When it last changed"),
				example: "updated:after(2026-10)"
			},
			{
				key: "downloads",
				kind: "number",
				get: (i) => i.downloads,
				description: k("How many times it was downloaded"),
				example: "downloads:over(100)"
			},
			{
				key: "tag",
				kind: "text",
				get: (i) => i.tags,
				description: k("Has this tag"),
				example: "tag:anime"
			},
			{
				key: "is",
				kind: "enum",
				values: [{ value: "hidden", label: k("Hidden"), test: (i) => i.hidden }],
				description: k("Needs attention"),
				example: "is:hidden"
			}
		],
		sorts: [
			{ key: "name", label: k("Name"), dir: "asc", compare: (a, b) => a.name.localeCompare(b.name) }
		],
		defaultSort: "name",
		href: noHref ? undefined : (i) => `/items/${i.name}`
	};

	// svelte-ignore state_referenced_locally
	const query = $state({ value: initial });
	const list = useListQuery(() => items, config, query);
</script>

<SearchToolbar {list} {total} {onPick} placeholder="Search items" />
<button
	type="button"
	onmousedown={(e) => e.preventDefault()}
	onclick={() => (query.value = "is:hidden")}>Set from outside</button
>
