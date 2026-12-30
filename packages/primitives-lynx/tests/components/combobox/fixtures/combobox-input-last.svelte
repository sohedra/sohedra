<script lang="ts">
	import { Combobox, Dialog } from "../../../../src/index.js";
</script>

<Dialog.Root defaultOpen>
	<Dialog.Portal data-testid="dialog-portal">
		<Dialog.Popup>
			<Combobox.Root items={["Ankara", "Berlin"]} defaultOpen>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup data-testid="popup"><text>Cities</text></Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
				<Combobox.Input data-testid="input" />
			</Combobox.Root>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
