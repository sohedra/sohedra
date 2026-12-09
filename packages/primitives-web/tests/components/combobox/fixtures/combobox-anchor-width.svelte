<!--
  The `default anchor` trees: an open combobox whose Input is 120px wide, beside a 240px
  Trigger, or (`inputGroup`) both inside a 240px InputGroup. The Positioner's `sideOffset` hands
  `onAnchorWidth` the width of the anchor it positions against.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		inputGroup = false,
		onAnchorWidth,
	}: { inputGroup?: boolean; onAnchorWidth: (width: number) => void } = $props();

	function sideOffset(data: { anchor: { width: number } }) {
		onAnchorWidth(data.anchor.width);
		return 0;
	}
</script>

<Combobox.Root open>
	{#if inputGroup}
		<Combobox.InputGroup style="width: 240px">
			<Combobox.Input data-testid="input" style="width: 120px" />
			<Combobox.Trigger>Open</Combobox.Trigger>
		</Combobox.InputGroup>
	{:else}
		<Combobox.Input data-testid="input" style="width: 120px" />
		<Combobox.Trigger style="width: 240px">Open</Combobox.Trigger>
	{/if}
	<Combobox.Portal>
		<Combobox.Positioner {sideOffset}>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Item value="One">One</Combobox.Item>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
