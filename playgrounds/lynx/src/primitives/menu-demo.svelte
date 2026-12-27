<script lang="ts">
	import { Menu } from "@sohedra/primitives-lynx/menu";

	let last = $state("none");
	const button =
		"align-self: flex-start; margin-top: 12px; padding: 12px; border-radius: 8px; background-color: #f5f5f5; border: 1px solid #d4d4d4";
	const popup = "padding: 6px 0; border-radius: 12px; background-color: #ffffff";
	const item = "padding: 12px 20px";
	const row = `${item}; display: flex; flex-direction: row; justify-content: space-between`;
	let wraps = $state(true);
	let theme = $state("Light");
	const dim = "background-color: rgba(0, 0, 0, 0.2)";
</script>

<text>{last}</text>
<Menu.Root
	onOpenChange={(open, { reason }) => (last = `${open ? "opened" : "closed"} by ${reason}`)}
>
	<Menu.Trigger style={button}><text>File</text></Menu.Trigger>
	<Menu.Portal>
		<Menu.Backdrop style={dim} />
		<Menu.Positioner align="start" sideOffset={6}>
			<Menu.Popup style={popup}>
				<Menu.Group>
					<Menu.GroupLabel style={item}><text style="color: #737373">Edit</text></Menu.GroupLabel>
					{#each ["Copy", "Cut", "Paste"] as name (name)}
						<Menu.Item
							label={name}
							disabled={name === "Paste"}
							class="menu-item"
							style={item}
							ontap={() => (last = name)}><text>{name}</text></Menu.Item
						>
					{/each}
				</Menu.Group>
				<Menu.Separator style="height: 1px; background-color: #e5e5e5" />
				<Menu.Item label="Pin" closeOnClick={false} style={item} ontap={() => (last = "Pin")}
					><text>Pin, and stay open</text></Menu.Item
				>
				<Menu.CheckboxItem label="Wrap lines" class="menu-item" style={row} bind:checked={wraps}>
					<text>Wrap lines</text>
					<Menu.CheckboxItemIndicator><text>✓</text></Menu.CheckboxItemIndicator>
				</Menu.CheckboxItem>
				<Menu.SubmenuRoot>
					<Menu.SubmenuTrigger label="Theme" style={row}
						><text>Theme</text><text>›</text></Menu.SubmenuTrigger
					>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup style={`${popup}; background-color: #fef3c7`}>
								<Menu.RadioGroup bind:value={theme}>
									{#each ["Light", "Dark"] as value (value)}
										<Menu.RadioItem {value} label={value} style={row}>
											<text>{value}</text>
											<Menu.RadioItemIndicator><text>✓</text></Menu.RadioItemIndicator>
										</Menu.RadioItem>
									{/each}
								</Menu.RadioGroup>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>

<Menu.Root>
	<Menu.Trigger style={button}><text>Long menu</text></Menu.Trigger>
	<Menu.Portal>
		<Menu.Backdrop style={dim} />
		<Menu.Positioner align="start" sideOffset={6}>
			<Menu.Popup style={popup}>
				<Menu.List>
					{#each { length: 40 }, index (index)}
						<Menu.Item
							label={`Line ${index + 1}`}
							style={item}
							ontap={() => (last = `${index + 1}`)}><text>Line {index + 1}</text></Menu.Item
						>
					{/each}
				</Menu.List>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>

<style>
	:global(.menu-item.ui-disabled) {
		opacity: 0.4;
	}
</style>
