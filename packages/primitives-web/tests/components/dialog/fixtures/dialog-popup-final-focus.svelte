<!--
  The `prop: finalFocus` trees: an input before and after a modal dialog whose popup's
  `initialFocus` is the input before it; `withFinalFocus` makes the input after it `finalFocus`.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { withFinalFocus = false }: { withFinalFocus?: boolean } = $props();

	let initial: HTMLInputElement | null = $state(null);
	let final: HTMLInputElement | null = $state(null);
</script>

<div>
	<input data-testid="initial-outside" bind:this={initial} />
	<Dialog.Root>
		<Dialog.Backdrop />
		<Dialog.Trigger>Open</Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Popup initialFocus={initial} finalFocus={withFinalFocus ? final : undefined}>
				<Dialog.Close>Close</Dialog.Close>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
	<input data-testid="final-outside" bind:this={final} />
</div>
