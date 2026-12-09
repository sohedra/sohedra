<!--
  `describe('canceling changes')`'s checkbox items: one whose `onCheckedChange` cancels, and
  (`controlled`) the `ControlledCheckbox`, whose `checked` follows `onCheckedChange`.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { controlled = false }: { controlled?: boolean } = $props();

	let checked = $state(false);
</script>

<Menu.FilterProvider>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						{#if controlled}
							<Menu.CheckboxItem
								closeOnClick={false}
								{checked}
								onCheckedChange={(next) => (checked = next)}
							>
								Show hidden
							</Menu.CheckboxItem>
						{:else}
							<Menu.CheckboxItem
								closeOnClick={false}
								onCheckedChange={(_, details) => details.cancel()}
							>
								Show hidden
							</Menu.CheckboxItem>
						{/if}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
