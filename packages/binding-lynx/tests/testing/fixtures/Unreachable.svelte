<script lang="ts">
	let { log }: { log: (what: string) => void } = $props();

	let isThere = $state(true);
	let display = $state("flex");
</script>

{#if isThere}<view data-testid="gone" ontap={() => log("gone")}></view>{/if}
<view style:display><view data-testid="hidden" ontap={() => log("hidden")}></view></view>
<view user-interaction-enabled={false}>
	<view data-testid="off" ontap={() => log("off")}></view>
</view>
<view
	data-testid="change"
	ontap={() => {
		isThere = false;
		display = "none";
	}}
></view>
