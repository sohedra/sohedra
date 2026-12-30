<!--
  The trees of MenuFilterPopup.test.tsx: a filterable menu open by default whose list holds a
  group (`withExtraAction: false`), or an extra button before the list, in `orientation` and
  `direction`.
-->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Menu } from "#lib/components/menu/index.js";

	let {
		withExtraAction = false,
		orientation = "vertical",
		direction = "ltr",
	}: {
		withExtraAction?: boolean;
		orientation?: "vertical" | "horizontal";
		direction?: "ltr" | "rtl";
	} = $props();
</script>

<DirectionProvider {direction}>
	<Menu.FilterProvider>
		<Menu.Root defaultOpen {orientation}>
			<Menu.Trigger>Actions</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter actions" />
						{#if withExtraAction}
							<button type="button">Extra action</button>
							<Menu.List>
								<Menu.Item>Rename</Menu.Item>
								<Menu.Item>Copy</Menu.Item>
								<Menu.Item>Delete</Menu.Item>
							</Menu.List>
						{:else}
							<Menu.List>
								<Menu.Group>
									<Menu.GroupLabel>Edit</Menu.GroupLabel>
									<Menu.Item>Rename</Menu.Item>
								</Menu.Group>
							</Menu.List>
						{/if}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
</DirectionProvider>
