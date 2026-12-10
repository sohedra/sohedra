<!--
  A Select whose item opens a Dialog the app holds, which the demo can't: where focus returns when
  the dialog closes. "Before" stands for the control focused before the select.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Select } from "#lib/components/select/index.js";

	let { keepMountedDialog = false }: { keepMountedDialog?: boolean } = $props();

	let open = $state(false);
</script>

<button type="button" tabindex="0">Before</button>
<Select.Root>
	<Select.Trigger data-testid="source-trigger">Select</Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup>
				<Select.Item value="custom" onclick={() => (open = true)}>Custom</Select.Item>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
<Dialog.Root bind:open>
	<Dialog.Portal keepMounted={keepMountedDialog}>
		<Dialog.Popup>
			<Dialog.Close>Close</Dialog.Close>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
