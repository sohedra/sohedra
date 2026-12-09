<!-- The `Test` of the keepMounted dialog cases: an inline combobox (`multiple` or single) of Apple and Banana inside a Dialog whose Portal stays mounted, both sharing the fixture's `open` (the… -->
<script lang="ts">
	import type { ComboboxRootHighlightEventDetails } from "#lib/components/combobox/combobox-types.js";
	import { Combobox } from "#lib/components/combobox/index.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		multiple,
		onItemHighlighted,
		onValueChange,
	}: {
		multiple: boolean;
		onItemHighlighted: (item: unknown, details: ComboboxRootHighlightEventDetails) => void;
		onValueChange: (value: unknown) => void;
	} = $props();

	let open = $state(false);
</script>

<Combobox.Root
	inline
	{multiple}
	items={["Apple", "Banana"]}
	bind:open
	{onItemHighlighted}
	onValueChange={(value: unknown) => {
		onValueChange(value);
		open = false;
	}}
>
	<Dialog.Root bind:open>
		<Dialog.Trigger>Choose fruit</Dialog.Trigger>
		<Dialog.Portal keepMounted>
			<!-- Positioned, so it sits above the modal backdrop. -->
			<Dialog.Popup
				aria-label="Fruit chooser"
				style="position: relative; opacity: {open ? 1 : 0}; transition: opacity 50ms"
			>
				<Combobox.Input />
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(item: string)}
							<Combobox.Item value={item}>{item}</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
				<Dialog.Close>Done</Dialog.Close>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</Combobox.Root>
