<!-- A navigation menu as a page renders it, for the axe checks: every part, two items with
  content (one holding a nested menu with its own popup), a plain link item, and an arrow and
  backdrop around the popup. -->
<script lang="ts">
	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";

	let {
		orientation = "horizontal",
		defaultValue = null,
		nestedDefaultValue = null,
	}: {
		orientation?: "horizontal" | "vertical";
		defaultValue?: string | null;
		nestedDefaultValue?: string | null;
	} = $props();
</script>

<NavigationMenu.Root aria-label="Main" {orientation} {defaultValue}>
	<NavigationMenu.List>
		<NavigationMenu.Item value="overview">
			<NavigationMenu.Trigger>Overview<NavigationMenu.Icon /></NavigationMenu.Trigger>
			<NavigationMenu.Content>
				<NavigationMenu.Link href="#quick-start" active>Quick start</NavigationMenu.Link>
				<NavigationMenu.Link href="#accessibility">Accessibility</NavigationMenu.Link>
				<NavigationMenu.Root defaultValue={nestedDefaultValue}>
					<NavigationMenu.List>
						<NavigationMenu.Item value="guides">
							<NavigationMenu.Trigger>Guides<NavigationMenu.Icon /></NavigationMenu.Trigger>
							<NavigationMenu.Content>
								<NavigationMenu.Link href="#styling">Styling</NavigationMenu.Link>
							</NavigationMenu.Content>
						</NavigationMenu.Item>
					</NavigationMenu.List>
					<NavigationMenu.Portal>
						<NavigationMenu.Positioner side="right">
							<NavigationMenu.Popup aria-label="Guides">
								<NavigationMenu.Viewport />
							</NavigationMenu.Popup>
						</NavigationMenu.Positioner>
					</NavigationMenu.Portal>
				</NavigationMenu.Root>
			</NavigationMenu.Content>
		</NavigationMenu.Item>
		<NavigationMenu.Item value="handbook">
			<NavigationMenu.Trigger>Handbook<NavigationMenu.Icon /></NavigationMenu.Trigger>
			<NavigationMenu.Content>
				<NavigationMenu.Link href="#composition" closeOnClick>Composition</NavigationMenu.Link>
			</NavigationMenu.Content>
		</NavigationMenu.Item>
		<NavigationMenu.Item>
			<NavigationMenu.Link href="#github">GitHub</NavigationMenu.Link>
		</NavigationMenu.Item>
	</NavigationMenu.List>
	<NavigationMenu.Portal>
		<NavigationMenu.Backdrop />
		<NavigationMenu.Positioner sideOffset={8}>
			<NavigationMenu.Popup aria-label="Main menu">
				<NavigationMenu.Arrow />
				<NavigationMenu.Viewport />
			</NavigationMenu.Popup>
		</NavigationMenu.Positioner>
	</NavigationMenu.Portal>
</NavigationMenu.Root>
