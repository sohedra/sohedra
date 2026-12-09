<!-- The MenuFilterRoot.test.tsx item-variant trees: "filters each menu item variant without changing its role" (`variant="all"`: an item, a checkbox item, a radio item and a link item, open… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { variant }: { variant: "all" | "checkbox" } = $props();
</script>

{#if variant === "all"}
	<Menu.FilterProvider defaultValue="banana">
		<Menu.Root open>
			<Menu.Trigger>Fruit</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter fruit" />
						<Menu.List>
							<Menu.Item>Apple</Menu.Item>
							<Menu.CheckboxItem>Banana</Menu.CheckboxItem>
							<Menu.RadioGroup>
								<Menu.RadioItem value="cherry">Cherry</Menu.RadioItem>
							</Menu.RadioGroup>
							<Menu.LinkItem href="#date">Date</Menu.LinkItem>
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
{:else}
	<Menu.FilterProvider>
		<Menu.Root open>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter settings" />
						<Menu.List>
							<Menu.CheckboxItem defaultChecked>Show details</Menu.CheckboxItem>
							<Menu.Item>Rename</Menu.Item>
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
{/if}
