<!-- Buttons that unmount every root and mount them again with a longer title. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
	let showToasts = $state(true);
	let longTitle = $state(false);
</script>

{#snippet longTitleText()}This title is much longer than before{/snippet}

<button type="button" onclick={() => manager.add({ id: "save", title: "Saved", timeout: 0 })}>
	add
</button>
<button type="button" onclick={() => (showToasts = false)}>hide</button>
<button
	type="button"
	onclick={() => {
		longTitle = true;
		showToasts = true;
	}}
>
	show
</button>
<Toast.Viewport>
	{#if showToasts}
		{#each manager.toasts as toastItem (toastItem.id)}
			<Toast.Root toast={toastItem} data-testid="toast-root" style="width: 30px">
				<Toast.Title children={longTitle ? longTitleText : undefined} />
			</Toast.Root>
		{/each}
	{/if}
</Toast.Viewport>
