<!--
  An open alert dialog inside a dialog that is itself inside a popover: the dialog counts as
  nested (it hangs under a floating element), so the alert dialog in its popup does too.
-->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";

	import NestedFlag from "./alert-dialog-nested-flag.svelte";
</script>

<Popover.Root open>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup>
				<Dialog.Root open>
					<Dialog.Portal>
						<Dialog.Popup>
							<AlertDialog.Root open>
								<NestedFlag />
								<AlertDialog.Portal>
									<AlertDialog.Popup>Alert</AlertDialog.Popup>
								</AlertDialog.Portal>
							</AlertDialog.Root>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
