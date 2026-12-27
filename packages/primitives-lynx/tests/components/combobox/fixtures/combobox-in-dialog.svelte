<!-- A combobox in an open dialog, its input beside its popup. -->
<script lang="ts">
	import { Combobox, Dialog } from "../../../../src/index.js";
</script>

<Dialog.Root defaultOpen>
	<Dialog.Portal data-testid="dialog-portal">
		<Dialog.Popup>
			<Combobox.Root items={["Ankara", "Berlin"]}>
				<Combobox.Input data-testid="input" />
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup data-testid="popup"><text>Cities</text></Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
