<!--
  The `createComponent` for `positionerConformanceTests` in ComboboxPositioner.test.tsx:
  Root, Input (the anchor, given the trigger's props), Portal, Positioner and Popup. Each part
  spreads its props. The input is labelled, as a page would.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		root = {},
		trigger = {},
		positioner = {},
		popup = {},
	}: {
		root?: Record<string, unknown>;
		trigger?: Record<string, unknown>;
		positioner?: Record<string, unknown>;
		popup?: Record<string, unknown>;
	} = $props();
</script>

<Combobox.Root {...root}>
	<Combobox.Input aria-label="Search" {...trigger} />
	<Combobox.Portal>
		<Combobox.Positioner {...positioner}>
			<Combobox.Popup {...popup}>Popup</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
