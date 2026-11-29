<!--
  The Dialog.Backdrop trees: an open dialog whose Root holds a Backdrop, with `levels - 1`
  open dialogs nested in each other's popups, each with its own Backdrop, whose test ids are
  `testIds` (one per level). The nested roots bind `open` (React's `open={x} onOpenChange={setX}`).
  `forceRender` goes to every backdrop.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { testIds, forceRender }: { testIds: string[]; forceRender?: boolean } = $props();

	const levels = $derived(testIds.length);

	let level2Open = $state(true);
	let level3Open = $state(true);
</script>

<Dialog.Root open>
	<Dialog.Backdrop data-testid={testIds[0]} {forceRender} />
	<Dialog.Portal>
		<Dialog.Popup>
			Level 1 dialog
			{#if levels > 1}
				<Dialog.Root bind:open={level2Open}>
					<Dialog.Backdrop data-testid={testIds[1]} {forceRender} />
					<Dialog.Portal>
						<Dialog.Popup>
							Level 2 dialog
							{#if levels > 2}
								<Dialog.Root bind:open={level3Open}>
									<Dialog.Backdrop data-testid={testIds[2]} {forceRender} />
									<Dialog.Portal>
										<Dialog.Popup>Level 3 dialog</Dialog.Popup>
									</Dialog.Portal>
								</Dialog.Root>
							{/if}
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			{/if}
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
