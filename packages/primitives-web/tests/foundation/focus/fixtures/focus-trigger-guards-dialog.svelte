<!-- A non-modal Popover inside a modal Dialog's popup, for the trigger guards inside a focus trap. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";

	let { direction }: { direction: "forward" | "backward" } = $props();
</script>

<button>Outside dialog</button>
<Dialog.Root defaultOpen>
	<Dialog.Portal>
		<Dialog.Popup style="position: relative">
			{#if direction === "forward"}<button>Inside dialog</button>{/if}
			<Popover.Root modal={false}>
				<Popover.Trigger tabindex={-1}>Toggle</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup data-testid="popup">
							<button data-testid="inside">Inside</button>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
			{#if direction === "backward"}<button>Inside dialog</button>{/if}
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
