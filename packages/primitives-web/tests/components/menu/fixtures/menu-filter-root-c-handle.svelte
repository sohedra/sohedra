<!--
  `describe('handle')`: triggers outside a filterable root, attached with a handle. `variant`
  `single` renders the root first and one trigger after it (`DetachedTriggerMenu`); `two` renders
  two triggers before the root (`DetachedTriggersMenu`).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		variant = "single",
		onItemHighlighted,
	}: {
		variant?: "single" | "two";
		onItemHighlighted?: MenuRootProps["onItemHighlighted"];
	} = $props();

	const handle = Menu.createHandle();
</script>

{#if variant === "two"}
	<Menu.Trigger {handle}>First trigger</Menu.Trigger>
	<Menu.Trigger {handle}>Second trigger</Menu.Trigger>
{/if}
<Menu.FilterProvider>
	<Menu.Root {handle} {onItemHighlighted}>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item>Rename</Menu.Item>
						{#if variant === "two"}
							<Menu.Item>Delete</Menu.Item>
						{/if}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
{#if variant === "single"}
	<Menu.Trigger {handle}>Actions</Menu.Trigger>
{/if}
