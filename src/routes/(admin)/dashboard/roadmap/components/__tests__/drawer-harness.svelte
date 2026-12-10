<script lang="ts">
	import CardDrawer from "../card-drawer.svelte";
	import { setDashboardLayout } from "../../../context";
	import type { BoardDrag } from "../../board-drag.svelte";
	import type { RoadmapBoard } from "../../board.svelte";

	let { board, drag, id }: { board: RoadmapBoard; drag: BoardDrag; id: string | null } = $props();

	setDashboardLayout({
		get layout() {
			return { rail: 240, editor: 480, pinned: true } as never;
		},
		isDesktop: true,
		setEditor: () => {}
	});
</script>

<CardDrawer {board} {drag} {id} onClose={() => {}} onOpen={() => {}} />
