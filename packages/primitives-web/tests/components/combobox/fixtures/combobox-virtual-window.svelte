<!-- The `App` of the externally virtualized case: a virtualized combobox of 100 items with its input inside the popup, rendering a window of ten (virtual-window-items.svelte) that an item… -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	import VirtualWindowItems from "./combobox-virtual-window-items.svelte";

	let { items, scrollToIndex }: { items: string[]; scrollToIndex: (index: number) => void } =
		$props();

	let windowStart = $state(80);
</script>

<Combobox.Root
	{items}
	defaultValue="item-080"
	virtualized
	onItemHighlighted={(item, { index }) => {
		if (item) {
			scrollToIndex(index);
			queueMicrotask(() => (windowStart = index));
		}
	}}
>
	<Combobox.Trigger data-testid="trigger"><Combobox.Value /></Combobox.Trigger>
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.Input data-testid="input" />
				<Combobox.List>
					<VirtualWindowItems
						{windowStart}
						setWindowStart={(start) => (windowStart = start)}
						total={items.length}
					/>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
