<!--
  A menubar as a page has it: three menus (the last disabled), one with a submenu; `orientation`
  and `modal` set the menubar.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import { Menubar } from "#lib/components/menubar/index.js";

	let {
		orientation = "horizontal",
		modal = true,
	}: { orientation?: "horizontal" | "vertical"; modal?: boolean } = $props();
</script>

<main>
	<Menubar aria-label="Application" {orientation} {modal}>
		<Menu.Root>
			<Menu.Trigger>File</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Item>New</Menu.Item>
						<Menu.Item>Open</Menu.Item>
						<Menu.SubmenuRoot>
							<Menu.SubmenuTrigger>Export</Menu.SubmenuTrigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup>
										<Menu.Item>PDF</Menu.Item>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.SubmenuRoot>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
		<Menu.Root>
			<Menu.Trigger>Edit</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Item>Undo</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
		<Menu.Root disabled>
			<Menu.Trigger>Help</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Item>About</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menubar>
</main>
