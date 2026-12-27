<script lang="ts">
	import { Menu } from "@sohedra/primitives-lynx/menu";

	let last = $state("none");
	const button =
		"align-self: flex-start; margin-top: 12px; padding: 12px; border-radius: 8px; background-color: #f5f5f5; border: 1px solid #d4d4d4";
	const popup = "padding: 6px 0; border-radius: 12px; background-color: #ffffff";
	const item = "padding: 12px 20px";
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
