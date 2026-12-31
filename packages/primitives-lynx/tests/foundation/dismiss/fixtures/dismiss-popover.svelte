<!-- An open popover with a note in it that a tap removes at once, and a button that opens an alert dialog at
     once; and what happened. -->
<script lang="ts">
	import { flushSync } from "svelte";

	import { AlertDialog, Popover } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();

	let hasNote = $state(true);
	let isAsking = $state(false);
	// As on a phone, where the page hears a tap after what that changed is drawn.
	function remove() {
		hasNote = false;
		flushSync();
	}
	function ask() {
		isAsking = true;
		flushSync();
	}
</script>

<view data-testid="page">
	<Popover.Root defaultOpen onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup data-testid="popup">
					{#if hasNote}
						<view data-testid="note" ontap={remove}><text>Note</text></view>
					{/if}
					<view data-testid="ask" ontap={ask}><text>Ask</text></view>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
	<AlertDialog.Root
		bind:open={isAsking}
		onOpenChange={(open, { reason }) => void log.push(`alert:${open}:${reason}`)}
	>
		<AlertDialog.Portal>
			<AlertDialog.Popup data-testid="alert"><text>Sure?</text></AlertDialog.Popup>
		</AlertDialog.Portal>
	</AlertDialog.Root>
</view>
