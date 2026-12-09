<!--
  A combobox whose input a plain `<label for>` names, with a button after it: what a page puts
  around the input outside the popup. The tree's Combobox.Label labels the trigger only.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
</script>

<div>
	<label for="fruit" data-testid="label">Fruit</label>
	<Combobox.Root items={["apple", "banana"]}>
		<Combobox.Input id="fruit" />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.List>
						<Combobox.Item value="apple">apple</Combobox.Item>
						<Combobox.Item value="banana">banana</Combobox.Item>
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
	<button data-testid="outside">Outside</button>
</div>
