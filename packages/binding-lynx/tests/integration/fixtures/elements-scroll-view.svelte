<!-- A scroll view holding `rows` views directly, and `nested` more inside one view. -->
<script lang="ts">
	let { rows = 0, nested = 0 }: { rows?: number; nested?: number } = $props();
</script>

<scroll-view>
	{#each { length: rows }, row (row)}<view></view>{/each}
	<view
		>{#each { length: nested }, row (row)}<view></view>{/each}</view
	>
</scroll-view>
