<!--
  The `SiblingSubmenus`: two filterable submenus side by side. Each closes 10ms after the
  pointer leaves its trigger, and the second opens only after a 50ms rest, so after the first one
  has unmounted.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { onRootInputFocus }: { onRootInputFocus?: () => void } = $props();
</script>

{#snippet submenu(label: string, delay: number)}
	<Menu.FilterProvider>
		<Menu.SubmenuRoot>
			<Menu.SubmenuTrigger {delay} closeDelay={10}>{label}</Menu.SubmenuTrigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label={`Filter ${label}`} />
						<Menu.List>
							<Menu.Item>Option</Menu.Item>
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.SubmenuRoot>
	</Menu.FilterProvider>
{/snippet}

<Menu.FilterProvider>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" onfocus={() => onRootInputFocus?.()} />
					<Menu.List>
						{@render submenu("Move to folder", 0)}
						{@render submenu("Share", 50)}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
