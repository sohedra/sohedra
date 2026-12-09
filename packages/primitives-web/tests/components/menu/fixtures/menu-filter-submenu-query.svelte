<!-- The `ControlledSubmenu` and `CancelingSubmenu` (MenuFilterSubmenuRoot.test.tsx): a filterable menu open by default whose list holds a filterable submenu open by default. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuFilterProviderChangeEventDetails } from "#lib/components/menu/menu-types.js";

	let {
		mode = "controlled",
		onValueChange,
	}: {
		mode?: "controlled" | "cancel";
		onValueChange?: (value: string, reason: string) => void;
	} = $props();

	let inputValue = $state("pro");

	function handleControlled(next: string, details: MenuFilterProviderChangeEventDetails) {
		onValueChange?.(next, details.reason);
		inputValue = next;
	}
</script>

{#snippet submenu()}
	<Menu.SubmenuRoot defaultOpen>
		<Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter folders" />
					<Menu.List>
						<Menu.Item>Projects</Menu.Item>
						{#if mode === "controlled"}<Menu.Item>Archive</Menu.Item>{/if}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.SubmenuRoot>
{/snippet}

<Menu.FilterProvider>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						{#if mode === "controlled"}
							<Menu.FilterProvider value={inputValue} onValueChange={handleControlled}>
								{@render submenu()}
							</Menu.FilterProvider>
						{:else}
							<Menu.FilterProvider
								defaultValue="pro"
								onValueChange={(_, details) => details.cancel()}
							>
								{@render submenu()}
							</Menu.FilterProvider>
						{/if}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
