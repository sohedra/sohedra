<!--
  The popup in a `display: contents` form between two outside buttons: `initial`, a closed
  non-modal dialog; `trap`, an open `trap-focus` one (`tabindex="0"`: WebKit's Tab skips buttons).
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { variant }: { variant: "initial" | "trap" } = $props();
</script>

<div>
	<button data-testid="outside-before">Outside before</button>
	{#if variant === "initial"}
		<Dialog.Root modal={false}>
			<Dialog.Trigger>Open</Dialog.Trigger>
			<Dialog.Portal>
				<form style="display: contents">
					<Dialog.Popup data-testid="dialog-popup">
						<input data-testid="dialog-input" />
						<button type="button">Close</button>
					</Dialog.Popup>
				</form>
			</Dialog.Portal>
		</Dialog.Root>
	{:else}
		<Dialog.Root defaultOpen modal="trap-focus">
			<Dialog.Portal>
				<form style="display: contents">
					<Dialog.Popup data-testid="dialog-popup">
						<input data-testid="first-input" />
						<button type="button" tabindex="0" data-testid="second-button">Second</button>
					</Dialog.Popup>
				</form>
			</Dialog.Portal>
		</Dialog.Root>
	{/if}
	<button data-testid="outside-after">Outside after</button>
</div>
