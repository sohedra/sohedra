<!-- The trees of useMenuFilterSubmenuTrigger.test.tsx. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		variant = "filterable",
	}: { variant?: "filterable" | "plain" | "override" | "root-trigger" } = $props();
</script>

{#if variant === "filterable"}
	<Menu.FilterProvider>
		<Menu.Root open>
			<Menu.Trigger>Actions</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter actions" />
						<Menu.List>
							<Menu.Item>Rename</Menu.Item>
							<Menu.FilterProvider>
								<Menu.SubmenuRoot>
									<Menu.SubmenuTrigger openOnHover={false}>Move to folder</Menu.SubmenuTrigger>
									<Menu.Portal>
										<Menu.Positioner>
											<Menu.Popup>
												<Menu.Input aria-label="Filter folders" />
												<Menu.List>
													<Menu.Item>Documents</Menu.Item>
												</Menu.List>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.SubmenuRoot>
							</Menu.FilterProvider>
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
{:else if variant === "plain"}
	<Menu.FilterProvider>
		<Menu.Root defaultOpen>
			<Menu.Trigger>Actions</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter actions" />
						<Menu.List>
							<Menu.SubmenuRoot>
								<Menu.SubmenuTrigger>Sort by</Menu.SubmenuTrigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup>
											<Menu.Item>Name</Menu.Item>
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
{:else if variant === "override"}
	<Menu.FilterProvider>
		<Menu.Root defaultOpen>
			<Menu.Trigger>Actions</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter actions" />
						<Menu.List>
							<Menu.FilterProvider>
								<Menu.SubmenuRoot>
									<Menu.SubmenuTrigger aria-haspopup="menu">Move to</Menu.SubmenuTrigger>
									<Menu.Portal>
										<Menu.Positioner>
											<Menu.Popup>
												<Menu.List>
													<Menu.Item>Projects</Menu.Item>
												</Menu.List>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.SubmenuRoot>
							</Menu.FilterProvider>
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
{:else}
	<Menu.FilterProvider>
		<Menu.Root>
			<Menu.Trigger aria-haspopup="menu">Actions</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.List>
							<Menu.Item>Rename</Menu.Item>
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
{/if}
