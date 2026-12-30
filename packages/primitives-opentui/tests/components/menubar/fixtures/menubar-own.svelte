<!-- A menubar whose triggers and items are drawn by the app's own components, and a dialog one item opens. -->
<script lang="ts">
	import { Button, Dialog, Menu, Menubar } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();

	let isSharing = $state(false);
	const press = (item: string) => {
		log.push(item);
		isSharing = item === "Share";
	};
</script>

{#snippet menu(name: string, items: string[])}
	<Menu.Root>
		<Menu.Trigger id={name}>
			{#snippet render({ props, state })}
				<Button {...props} paddingX={1} backgroundColor={state.open ? "blue" : "black"}
					><text>{name}</text></Button
				>
			{/snippet}
		</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup id={`${name} popup`}>
					{#each items as item (item)}
						<Menu.Item id={`item ${item}`} label={item} onPress={() => press(item)}>
							{#snippet render({ props, state })}
								<box {...props} backgroundColor={state.highlighted ? "blue" : "black"}
									><text>{item}</text></box
								>
							{/snippet}
						</Menu.Item>
					{/each}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	<Menubar>{@render menu("file", ["Open", "Share"])}{@render menu("help", ["About"])}</Menubar>
	<Dialog.Root bind:open={isSharing}>
		<Dialog.Portal>
			<Dialog.Popup id="dialog" position="absolute" top={8} border>
				<Dialog.Close id="done"><text>Done</text></Dialog.Close>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</box>
