<!--
  The other trees of useMenuFilterItem.test.tsx: an open filterable menu (no trigger) with every
  item kind (`variant: "kinds"`, `onRenameClick` on the first), or a menu open by default with a
  disabled item between two others (`variant: "disabled"`, the `DisabledItemMenu`).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		variant = "kinds",
		onRenameClick,
		onDisabledClick,
	}: {
		variant?: "kinds" | "disabled";
		onRenameClick?: () => void;
		onDisabledClick?: () => void;
	} = $props();
</script>

{#if variant === "kinds"}
	<Menu.FilterProvider>
		<Menu.Root open>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter actions" />
						<Menu.List>
							<Menu.Item closeOnClick={false} onclick={() => onRenameClick?.()}>Rename</Menu.Item>
							<Menu.LinkItem href="#details">Open details</Menu.LinkItem>
							<Menu.CheckboxItem>Show details</Menu.CheckboxItem>
							<Menu.RadioGroup>
								<Menu.RadioItem value="date">Sort by date</Menu.RadioItem>
							</Menu.RadioGroup>
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
{:else}
	<Menu.FilterProvider>
		<Menu.Root defaultOpen>
			<Menu.Trigger>Actions</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter actions" />
						<Menu.List>
							<Menu.Item>Rename</Menu.Item>
							<Menu.Item disabled onclick={() => onDisabledClick?.()}>Archive</Menu.Item>
							<Menu.Item>Delete</Menu.Item>
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
{/if}
