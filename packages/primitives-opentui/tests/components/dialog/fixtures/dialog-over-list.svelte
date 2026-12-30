<!-- A dialog over a page that scrolls. -->
<script lang="ts">
	import { Dialog } from "../../../../src/index.js";

	let {
		modal = true,
		isLong = false,
	}: {
		log?: string[];
		modal?: boolean;
		/** Whether the popup is higher than the screen, in a viewport that scrolls. */
		isLong?: boolean;
	} = $props();
</script>

{#snippet popup()}
	<Dialog.Popup id="popup" top={isLong ? undefined : 8} border flexShrink={0}>
		{#each { length: isLong ? 20 : 1 }, line (line)}<text>line {line}</text>{/each}
		<Dialog.Close id="done"><text>Done</text></Dialog.Close>
	</Dialog.Popup>
{/snippet}

<box width="100%" height="100%">
	<Dialog.Root {modal}>
		<Dialog.Trigger id="trigger"><text>Open</text></Dialog.Trigger>
		<Dialog.Portal>
			{#if isLong}
				<Dialog.Viewport id="viewport">
					{#snippet render({ props, children })}
						<box {...props}><scrollbox height="100%">{@render children?.()}</scrollbox></box>
					{/snippet}
					{@render popup()}
				</Dialog.Viewport>
			{:else}
				{@render popup()}
			{/if}
		</Dialog.Portal>
	</Dialog.Root>
	<scrollbox height={5} flexShrink={0}>
		{#each { length: 30 }, row (row)}<text>row {row}</text>{/each}
	</scrollbox>
</box>
