<script lang="ts">
	import { Dialog, Select, type SelectRootProps } from "../../../../src/index.js";

	let { root = {} }: { log?: string[]; root?: Partial<SelectRootProps<string, boolean>> } =
		$props();
	let isNaming = $state(false);
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Select.Root onValueChange={(value) => (isNaming = String(value) === "new")} {...root}>
		<Select.Trigger id="trigger"><Select.Value placeholder="Pick a list" /></Select.Trigger>
		<Select.Portal>
			<Select.Positioner>
				<Select.Popup id="popup">
					<Select.Item id="item Inbox" value="inbox">
						<Select.ItemText>Inbox</Select.ItemText>
					</Select.Item>
					<Select.Item id="item New list" value="new">
						<Select.ItemText>New list</Select.ItemText>
					</Select.Item>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
	<Dialog.Root bind:open={isNaming}>
		<Dialog.Portal>
			<Dialog.Popup id="dialog" position="absolute" top={4} border>
				<Dialog.Title><text>Name the list</text></Dialog.Title>
				<Dialog.Close id="done"><text>Done</text></Dialog.Close>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</box>
