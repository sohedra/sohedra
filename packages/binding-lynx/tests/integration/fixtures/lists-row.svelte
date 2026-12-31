<script lang="ts">
	import type { RowData } from "./row-data.ts";

	let {
		id,
		label,
		key = String(id),
		wide,
		size,
		keeps,
		open = false,
		inner,
		ontap,
		onrow,
	}: RowData & {
		ontap?: (label: string) => void;
		onrow?: (id: number | string, element: unknown) => void;
	} = $props();
</script>

<list-item
	item-key={key}
	full-span={wide}
	estimated-main-axis-size-px={size}
	recyclable={keeps ? false : undefined}
	class={open ? "open" : "closed"}
>
	<text ontap={() => ontap?.(label)} {@attach (element) => onrow?.(id, element)}>{label}</text>
	{#if open}
		<view><text>{label} open</text></view>
	{/if}
	{#if inner}
		<list>
			{#each inner as each (each.id)}
				<list-item item-key={each.id}><text>{each.label}</text></list-item>
			{/each}
		</list>
	{/if}
</list-item>
