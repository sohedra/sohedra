<!--
  An uncontrolled Tooltip.Root whose triggers render in an `{#each}`, which the demo's fixed
  triggers can't: pressing a trigger closes the tooltip and removes that trigger in the same flush,
  while the Root stays mounted.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";

	let items = $state(["a", "b", "c"]);
	let pressed: string | null = null;
</script>

<Tooltip.Provider timeout={400}>
	<Tooltip.Root
		onOpenChange={(open) => {
			if (!open && pressed) {
				const removed = pressed;
				pressed = null;
				items = items.filter((item) => item !== removed);
			}
		}}
	>
		{#each items as item (item)}
			<Tooltip.Trigger
				data-testid={`trigger-${item}`}
				delay={0}
				onpointerdown={() => (pressed = item)}
			>
				{item}
			</Tooltip.Trigger>
		{/each}
		<Tooltip.Portal>
			<Tooltip.Positioner>
				<Tooltip.Popup data-testid="popup">Tip</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
</Tooltip.Provider>
