<!--
  The `style hooks` trees: an open Dialog (or AlertDialog, `parent="alert"`) whose Portal
  holds its popup and an open nested Dialog, which holds a closed third dialog.
-->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let { parent }: { parent: "dialog" | "alert" } = $props();
</script>

{#snippet nested()}
	<Dialog.Root open>
		<Dialog.Portal>
			<Dialog.Popup data-testid="nested-dialog">
				<Dialog.Root>
					<Dialog.Portal>
						<Dialog.Popup />
					</Dialog.Portal>
				</Dialog.Root>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{/snippet}

{#if parent === "dialog"}
	<Dialog.Root open>
		<Dialog.Portal>
			<Dialog.Popup data-testid="parent-dialog" />
			{@render nested()}
		</Dialog.Portal>
	</Dialog.Root>
{:else}
	<AlertDialog.Root open>
		<AlertDialog.Portal>
			<AlertDialog.Popup data-testid="parent-dialog" />
			{@render nested()}
		</AlertDialog.Portal>
	</AlertDialog.Root>
{/if}
