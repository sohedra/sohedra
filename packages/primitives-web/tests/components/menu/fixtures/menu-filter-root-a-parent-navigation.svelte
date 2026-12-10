<!-- The `ParentNavigationMenu`: a filterable submenu trigger among plain parent items. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { loopFocus, triggerLast = false }: { loopFocus: boolean; triggerLast?: boolean } = $props();
</script>

{#snippet submenu()}
	<Menu.FilterProvider>
		<Menu.SubmenuRoot>
			<Menu.SubmenuTrigger>Move to folder</Menu.SubmenuTrigger>
		</Menu.SubmenuRoot>
	</Menu.FilterProvider>
{/snippet}

<Menu.Root defaultOpen {loopFocus}>
	<Menu.Trigger>Actions</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#if !triggerLast}{@render submenu()}{/if}
				<Menu.Item disabled>Disabled</Menu.Item>
				<Menu.Item>Next</Menu.Item>
				{#if triggerLast}{@render submenu()}{/if}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
