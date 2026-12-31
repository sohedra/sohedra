<!--
  An initially open, triggerless menu that gains a real trigger when F2 is pressed on its "More"
  submenu trigger, or has one from the start (`initialTrigger`).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootChangeEventDetails } from "#lib/components/menu/menu-types.js";

	import Popup from "./menu-trigger-triggerless-popup.svelte";

	let {
		initialTrigger,
		onOpenChange,
	}: {
		initialTrigger: boolean;
		onOpenChange: (open: boolean, details: MenuRootChangeEventDetails) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let hasTrigger = $state(initialTrigger);
</script>

<Menu.Root defaultOpen modal={false} {onOpenChange}>
	{#if hasTrigger}
		<Menu.Trigger>Options</Menu.Trigger>
	{/if}
	<Popup>
		<Menu.SubmenuRoot>
			<Menu.SubmenuTrigger
				openOnHover={false}
				onkeydown={(event) => {
					if (event.key === "F2") {
						hasTrigger = true;
					}
				}}
			>
				More
			</Menu.SubmenuTrigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Item>Nested</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.SubmenuRoot>
	</Popup>
</Menu.Root>
