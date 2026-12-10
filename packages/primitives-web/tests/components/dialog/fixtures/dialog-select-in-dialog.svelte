<!--
  The "dismissing outside a nested select popup" tree: TestDialog (`variant`) whose popup
  holds a Select (modal by default, with its internal backdrop).
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

	import TestDialog, { type TestDialogVariant } from "./dialog-variants.svelte";

	let { variant = "contained" }: { variant?: TestDialogVariant } = $props();
</script>

{#snippet popupChildren()}
	<Select.Root>
		<Select.Trigger data-testid="select-trigger">Open select</Select.Trigger>
		<Select.Portal>
			<Select.Positioner data-testid="select-positioner">
				<Select.Popup>
					<Select.Item>Item</Select.Item>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
{/snippet}

<TestDialog {variant} {popupChildren} />
