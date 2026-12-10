<!--
  A modal Dialog holding a Popover whose button hides the popover's trigger as it closes it, as a
  step of a form does; with `live`, the dialog's trigger sits in a live region, which stays exposed
  behind the dialog. The demo has neither.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";

	let { live = false }: { live?: boolean } = $props();

	let step = $state(1);
</script>

<Dialog.Root>
	{#if live}
		<div aria-live="polite"><Dialog.Trigger>Create</Dialog.Trigger></div>
	{:else}
		<Dialog.Trigger>Create</Dialog.Trigger>
	{/if}
	<Dialog.Portal>
		<Dialog.Popup>
			<div hidden={step !== 1}>
				<Popover.Root>
					<Popover.Trigger>Template</Popover.Trigger>
					<Popover.Portal>
						<Popover.Positioner>
							<Popover.Popup>
								<Popover.Close onclick={() => (step = 2)}>Blank</Popover.Close>
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			</div>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
