<script lang="ts">
	let shown = $state(false);
</script>

<view class="root">
	<text class="title">Sources</text>
	<view class="toggle" ontap={() => (shown = !shown)}><text>Toggle</text></view>
	<svelte:element this={"view"} class="dynamic"></svelte:element>
	{#if shown}
		<view class="added"></view>
	{/if}
</view>
