<!--
	The canonical elements page: a view with a class, a branch with a label, a keyed row per entry of
	`rows`, and text put straight in the view, all from props.
-->
<script lang="ts">
	let {
		cls = "",
		show = false,
		label = "",
		rows = [],
		loose = "",
	}: { cls?: string; show?: boolean; label?: string; rows?: string[]; loose?: string } = $props();
</script>

<view class={cls}>
	{#if show}<text class="label">{label}</text>{/if}
	{#each rows as row (row)}<text>{row}</text>{/each}
	{loose}
</view>
