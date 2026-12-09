<!--
  A default-open filterable menu with a plain "Share" submenu. `exiting` is the
  `PlainSubmenuMenu`: both popups get a 300ms exit transition, and the submenu has only Email.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { exiting = false }: { exiting?: boolean } = $props();

	function attachStyle(node: HTMLElement) {
		const style = document.createElement("style");
		style.textContent =
			".exiting { transition: opacity 300ms; } .exiting[data-ending-style] { opacity: 0; }";
		node.append(style);
		return () => style.remove();
	}
</script>

<div {@attach attachStyle}>
	<Menu.FilterProvider>
		<Menu.Root defaultOpen>
			<Menu.Trigger>Actions</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup class={exiting ? "exiting" : undefined}>
						<Menu.Input aria-label="Filter actions" />
						<Menu.List>
							<Menu.Item>Rename</Menu.Item>
							<Menu.SubmenuRoot>
								<Menu.SubmenuTrigger>Share</Menu.SubmenuTrigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup class={exiting ? "exiting" : undefined} data-testid="submenu">
											<Menu.Item>Email</Menu.Item>
											{#if !exiting}
												<Menu.Item>Copy link</Menu.Item>
											{/if}
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.SubmenuRoot>
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
</div>
