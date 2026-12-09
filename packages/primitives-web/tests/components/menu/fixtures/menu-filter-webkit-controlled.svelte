<!--
  The `ControlledTest` (WebKit): an `autoHighlight="always"` menu that starts open, owns its
  `open` state, and closes itself once `close` turns on. The trigger opens on hover.
-->
<script lang="ts">
	import { watch } from "@sohedra/primitives-core/foundation/kernel";

	import { Menu } from "#lib/components/menu/index.js";

	let { close = false }: { close?: boolean } = $props();

	let open = $state(true);

	watch(
		() => close,
		(next) => {
			if (next) {
				open = false;
			}
		},
	);
</script>

<Menu.FilterProvider autoHighlight="always">
	<Menu.Root bind:open>
		<Menu.Trigger openOnHover delay={0}>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item>Apple</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
