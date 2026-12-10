<!--
  A multiple combobox (`rootProps`, e.g. `disabled` or `readOnly`) whose Chips hold two chips
  written out (`chip-a`, `chip-b`, each with its ChipRemove `remove-a`, `remove-b`) rather than
  rendered from the value, and a popup of directly rendered items a, b and c.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let { rootProps = {} }: { rootProps?: Record<string, unknown> } = $props();
</script>

<Combobox.Root multiple defaultValue={["a", "b"]} {...rootProps}>
	<Combobox.Input data-testid="input" />
	<Combobox.Chips>
		<Combobox.Chip data-testid="chip-a"
			><Combobox.ChipRemove data-testid="remove-a" /></Combobox.Chip
		>
		<Combobox.Chip data-testid="chip-b"
			><Combobox.ChipRemove data-testid="remove-b" /></Combobox.Chip
		>
	</Combobox.Chips>
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Item value="a">a</Combobox.Item>
					<Combobox.Item value="b">b</Combobox.Item>
					<Combobox.Item value="c">c</Combobox.Item>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
