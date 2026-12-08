<!--
  A non-modal Popover in an open `<dialog>`, with a Select in its popup; both portal into the
  dialog, one container for the two. "Save" follows the popover's trigger. The demo has no Select.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
	import { Select } from "#lib/components/select/index.js";

	let dialog: HTMLDialogElement | null = $state(null);
</script>

<dialog open bind:this={dialog}>
	<button type="button" tabindex="0">Before</button>
	<Popover.Root>
		<Popover.Trigger>Toggle</Popover.Trigger>
		<button type="button" tabindex="0" data-testid="focus-target">Save</button>
		<Popover.Portal container={dialog}>
			<Popover.Positioner>
				<Popover.Popup data-testid="popover-popup">
					<Select.Root>
						<Select.Trigger aria-label="Open nested">Pick</Select.Trigger>
						<Select.Portal container={dialog}>
							<Select.Positioner>
								<Select.Popup>
									<Select.Item value="item">Item</Select.Item>
								</Select.Popup>
							</Select.Positioner>
						</Select.Portal>
					</Select.Root>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
	<button type="button" tabindex="0">After</button>
</dialog>
