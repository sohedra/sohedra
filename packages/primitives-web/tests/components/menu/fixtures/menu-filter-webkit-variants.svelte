<!--
  The other WebKit trees: `checked` (checkbox and radio items), `triggers` (a link item, a
  filterable submenu and a plain submenu), `submenu` (an opened filterable submenu with its own
  input) and `plain` (a plain menu).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { variant }: { variant: "checked" | "triggers" | "submenu" | "plain" } = $props();
</script>

{#if variant === "plain"}
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Item>Apple</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{:else}
	<Menu.FilterProvider>
		<Menu.Root defaultOpen>
			<Menu.Trigger>Actions</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter actions" />
						<Menu.List>
							{#if variant === "checked"}
								<Menu.CheckboxItem defaultChecked>Details</Menu.CheckboxItem>
								<Menu.RadioGroup defaultValue="date">
									<Menu.RadioItem value="date">Date</Menu.RadioItem>
								</Menu.RadioGroup>
							{:else if variant === "triggers"}
								<Menu.LinkItem href="#docs">Documentation</Menu.LinkItem>
								<Menu.FilterProvider>
									<Menu.SubmenuRoot>
										<Menu.SubmenuTrigger>More actions</Menu.SubmenuTrigger>
										<Menu.Portal>
											<Menu.Positioner>
												<Menu.Popup>
													<Menu.List>
														<Menu.Item>Share</Menu.Item>
													</Menu.List>
												</Menu.Popup>
											</Menu.Positioner>
										</Menu.Portal>
									</Menu.SubmenuRoot>
								</Menu.FilterProvider>
								<Menu.SubmenuRoot>
									<Menu.SubmenuTrigger>Plain submenu</Menu.SubmenuTrigger>
									<Menu.Portal>
										<Menu.Positioner>
											<Menu.Popup>
												<Menu.Item>Copy</Menu.Item>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.SubmenuRoot>
							{:else}
								<Menu.FilterProvider>
									<Menu.SubmenuRoot>
										<Menu.SubmenuTrigger>More actions</Menu.SubmenuTrigger>
										<Menu.Portal>
											<Menu.Positioner>
												<Menu.Popup>
													<Menu.Input aria-label="Filter more actions" />
													<Menu.List>
														<Menu.Item>Share</Menu.Item>
													</Menu.List>
												</Menu.Popup>
											</Menu.Positioner>
										</Menu.Portal>
									</Menu.SubmenuRoot>
								</Menu.FilterProvider>
							{/if}
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
{/if}
