<!--
  A dialog ("Create") whose first step holds a menu ("Template"); its "Blank" item moves to step 2,
  hiding the menu trigger. `live` puts the dialog trigger in a live region.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Menu } from "#lib/components/menu/index.js";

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
		<!-- Positioned, as an app's dialog is, so it paints over the modal dialog's internal backdrop. -->
		<Dialog.Popup style="position: relative">
			<div hidden={step !== 1}>
				<Menu.Root>
					<Menu.Trigger>Template</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item onclick={() => (step = 2)}>Blank</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</div>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
