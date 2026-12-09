<!--
  The tree for clearing from inside the popup: a combobox (`defaultValue` a) whose Trigger
  shows a Combobox.Value (placeholder "None"); the popup holds the Input, a kept-mounted
  Combobox.Clear whose class is `visible` or `hidden` by its state, and a List with item a.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
</script>

<Combobox.Root defaultValue="a">
	<Combobox.Trigger data-testid="trigger">
		<Combobox.Value placeholder="None" />
	</Combobox.Trigger>
	<Combobox.Portal>
		<Combobox.Positioner data-testid="positioner">
			<Combobox.Popup>
				<Combobox.Input data-testid="input" />
				<Combobox.Clear
					keepMounted
					data-testid="clear"
					class={(state) => (state.visible ? "visible" : "hidden")}
				/>
				<Combobox.List>
					<Combobox.Item value="a">a</Combobox.Item>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
