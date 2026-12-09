<!--
  "follows a submenu trigger id change": an open menu whose submenu holds a store probe and a
  submenu trigger with the given `id`.
-->
<script lang="ts">
	import type { MenuRootView } from "@sohedra/primitives-core/menu";

	import { Menu } from "#lib/components/menu/index.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	import SubmenuStoreProbe from "./menu-submenu-store-probe.svelte";

	let { id, onStore }: { id: string; onStore: (store: MenuRootView<WebTypes>) => void } = $props();
</script>

<Menu.Root open>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.SubmenuRoot>
					<SubmenuStoreProbe {onStore} />
					<Menu.SubmenuTrigger {id}>More</Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>Monthly</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
