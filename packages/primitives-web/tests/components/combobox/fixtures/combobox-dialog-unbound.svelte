<!--
  An inline combobox of Apple, Banana and Cherry inside an uncontrolled Dialog whose Portal
  unmounts when it closes.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { Dialog } from "#lib/components/dialog/index.js";
</script>

<Combobox.Root inline items={["Apple", "Banana", "Cherry"]}>
	<Dialog.Root>
		<Dialog.Trigger>Choose fruit</Dialog.Trigger>
		<Dialog.Portal>
			<!-- Positioned, so it sits above the modal backdrop. -->
			<Dialog.Popup style="position: relative" aria-label="Fruit chooser">
				<Combobox.Input />
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(item: string)}
							<Combobox.Item value={item}>{item}</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</Combobox.Root>
