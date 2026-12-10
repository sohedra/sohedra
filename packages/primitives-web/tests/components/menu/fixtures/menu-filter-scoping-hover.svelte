<!--
  The `HoverMenu` (trigger key relay): a filterable menu whose trigger opens on hover.
  `onTriggerKeyDown` is the consumer's `onKeyDown` on the trigger.
-->
<script lang="ts">
	import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";

	import { Menu } from "#lib/components/menu/index.js";

	let {
		onTriggerKeyDown,
		deleteItem = true,
	}: {
		onTriggerKeyDown?: (event: SohedraEvent<KeyboardEvent>) => void;
		deleteItem?: boolean;
	} = $props();
</script>

<Menu.FilterProvider>
	<Menu.Root>
		<Menu.Trigger openOnHover delay={0} onkeydown={onTriggerKeyDown}>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item>Rename</Menu.Item>
						{#if deleteItem}
							<Menu.Item>Delete</Menu.Item>
						{/if}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
