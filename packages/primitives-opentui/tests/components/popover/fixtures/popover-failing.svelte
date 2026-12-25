<!-- A popover whose content fails once it is shown, in a boundary of the app. -->
<script lang="ts">
	import { Popover } from "../../../../src/index.js";

	function fail(): void {
		throw new Error("content failed");
	}
</script>

<svelte:boundary>
	<Popover.Root defaultOpen>
		<Popover.Trigger><text>Open</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner
				><Popover.Popup><text {@attach fail}>content</text></Popover.Popup></Popover.Positioner
			>
		</Popover.Portal>
	</Popover.Root>
	{#snippet failed(error)}<text>caught: {(error as Error).message.split("\n")[0]}</text>{/snippet}
</svelte:boundary>
<text>the rest</text>
