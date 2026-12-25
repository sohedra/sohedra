<script lang="ts">
	import Row from "./lists-row.svelte";
	import type { RowData } from "./row-data.ts";

	let {
		rows = [],
		shown = true,
		ontap,
		onrow,
	}: {
		rows?: RowData[];
		shown?: boolean;
		ontap?: (label: string) => void;
		onrow?: (id: number | string, element: unknown) => void;
	} = $props();
</script>

<view>
	{#if shown}
		<list list-type="single">
			{#each rows as row (row.id)}
				<Row {...row} {ontap} {onrow} />
			{/each}
		</list>
	{/if}
</view>
