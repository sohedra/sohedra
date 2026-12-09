<!-- An open context menu whose portal container sits inside the trigger. -->
<script lang="ts">
	import { ContextMenu } from "#lib/components/context-menu/index.js";

	let container: HTMLDivElement | undefined = $state();
</script>

<ContextMenu.Root defaultOpen>
	<ContextMenu.Trigger>
		Right click me
		<div bind:this={container}></div>
	</ContextMenu.Trigger>
	{#if container}
		<ContextMenu.Portal {container}>
			<ContextMenu.Positioner>
				<ContextMenu.Popup data-testid="popup" />
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	{/if}
</ContextMenu.Root>
