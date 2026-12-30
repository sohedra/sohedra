<script lang="ts">
	import { Combobox, keepPage } from "../../../../src/index.js";
	import WindowRows from "./combobox-window-rows.svelte";

	const ROWS = Array.from({ length: 100 }, (_, index) => `Row ${index}`);
	let first = $state(0);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Combobox.Root
		items={ROWS}
		virtualized
		onItemHighlighted={(_row, { index }) => (first = Math.max(0, index - 2))}
	>
		<Combobox.Input data-testid="input" />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup data-testid="popup">
					<Combobox.List><WindowRows {first} /></Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
</scroll-view>
