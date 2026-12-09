<!-- The `focus navigation` trees, each followed by an "after" input. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		variant = "focus",
		modal,
		submenu = false,
		openOnHover,
	}: {
		variant?: "focus" | "open-method" | "clear" | "touch";
		modal?: boolean;
		submenu?: boolean;
		openOnHover?: boolean;
	} = $props();
</script>

<div>
	{#if variant === "focus"}
		<Menu.FilterProvider>
			<Menu.Root defaultOpen {modal}>
				<Menu.Trigger>Actions</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup data-testid="popup">
							<Menu.Input aria-label="Filter actions" />
							<Menu.List>
								<Menu.Item>Rename</Menu.Item>
								{#if submenu}
									<Menu.FilterProvider>
										<Menu.SubmenuRoot>
											<Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
											<Menu.Portal>
												<Menu.Positioner>
													<Menu.Popup data-testid="submenu-popup">
														<Menu.Input aria-label="Filter more" />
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
		<input data-testid="after" />
	{:else if variant === "open-method"}
		<Menu.FilterProvider>
			<Menu.Root>
				<Menu.Trigger {openOnHover}>Actions</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup data-testid="popup">
							<Menu.Input aria-label="Filter actions" />
							<Menu.List>
								<Menu.Item>Rename</Menu.Item>
							</Menu.List>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		</Menu.FilterProvider>
		<input data-testid="after" />
	{:else if variant === "clear"}
		<Menu.FilterProvider defaultValue="re">
			<Menu.Root defaultOpen>
				<Menu.Trigger>Actions</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.Input aria-label="Filter actions" />
							<Menu.Clear aria-label="Clear query" />
							<Menu.List>
								<Menu.Item>Rename</Menu.Item>
								<Menu.Item>Delete</Menu.Item>
							</Menu.List>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		</Menu.FilterProvider>
		<input data-testid="after" />
	{:else}
		<Menu.FilterProvider>
			<Menu.Root>
				<input data-testid="after" />
				<Menu.Trigger>Actions</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup data-testid="popup">
							<Menu.Input aria-label="Filter actions" />
							<Menu.List>
								<Menu.Item>Rename</Menu.Item>
							</Menu.List>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		</Menu.FilterProvider>
	{/if}
</div>
