<!-- A combobox in an open dialog, its input beside its popup. -->
<script lang="ts">
	import { Combobox, Dialog } from "../../../../src/index.js";

	let { isInputLast = false, defaultValue }: { isInputLast?: boolean; defaultValue?: string } =
		$props();
</script>

<Dialog.Root defaultOpen>
	<Dialog.Portal data-testid="dialog-portal">
		<Dialog.Popup>
			<Combobox.Root items={["Ankara", "Berlin"]} {defaultValue} defaultOpen={isInputLast}>
				{#if !isInputLast}<Combobox.Input data-testid="input" />{/if}
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup data-testid="popup"><text>Cities</text></Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
				{#if isInputLast}<Combobox.Input data-testid="input" />{/if}
			</Combobox.Root>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
