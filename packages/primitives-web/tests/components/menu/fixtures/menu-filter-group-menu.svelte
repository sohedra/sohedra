<!--
  The trees of MenuFilterGroup.test.tsx: a filterable menu open by default whose list holds a radio
  group (`variant: "radio"`), or a group around a filterable, kept-mounted submenu with its own
  groups next to another group (`variant: "nested-submenu"`).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { variant = "radio" }: { variant?: "radio" | "nested-submenu" } = $props();
</script>

<Menu.FilterProvider>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						{#if variant === "radio"}
							<Menu.Item>Rename</Menu.Item>
							<Menu.RadioGroup data-testid="sort-group" defaultValue="date">
								<Menu.GroupLabel>Sort by</Menu.GroupLabel>
								<Menu.RadioItem value="date">Date modified</Menu.RadioItem>
								<Menu.RadioItem value="size">Size</Menu.RadioItem>
							</Menu.RadioGroup>
						{:else}
							<Menu.Group data-testid="organize-group">
								<Menu.GroupLabel>Organize</Menu.GroupLabel>
								<Menu.FilterProvider>
									<Menu.SubmenuRoot>
										<Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
										<Menu.Portal keepMounted>
											<Menu.Positioner>
												<Menu.Popup>
													<Menu.Input aria-label="Filter folders" />
													<Menu.List>
														<Menu.Group>
															<Menu.GroupLabel>Folders</Menu.GroupLabel>
															<Menu.Item>Projects</Menu.Item>
														</Menu.Group>
													</Menu.List>
												</Menu.Popup>
											</Menu.Positioner>
										</Menu.Portal>
									</Menu.SubmenuRoot>
								</Menu.FilterProvider>
							</Menu.Group>
							<Menu.Group>
								<Menu.GroupLabel>Other</Menu.GroupLabel>
								<Menu.Item>Rename</Menu.Item>
							</Menu.Group>
						{/if}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
