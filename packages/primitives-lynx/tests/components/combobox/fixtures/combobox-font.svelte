<script lang="ts">
	import { Combobox, type ComboboxRootProps, keepPage } from "../../../../src/index.js";

	let {
		hasStyledPlaceholder = false,
		...root
	}: { hasStyledPlaceholder?: boolean } & ComboboxRootProps<unknown, boolean> = $props();
</script>

{#snippet placeholder()}<text data-testid="placeholder">Any font</text>{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Combobox.Root {...root}>
		<Combobox.Trigger data-testid="trigger">
			<Combobox.Value
				data-testid="value"
				placeholder={hasStyledPlaceholder ? placeholder : "Pick a font"}
			/>
		</Combobox.Trigger>
	</Combobox.Root>
</scroll-view>
