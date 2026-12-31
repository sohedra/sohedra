<!--
  The "external scroll lock handoff" App: the button applies a third-party lock that clears
  200ms later and opens a controlled dialog.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { lock }: { lock: () => () => void } = $props();

	let open = $state(false);
	let timeout: ReturnType<typeof setTimeout> | undefined;

	$effect(() => () => clearTimeout(timeout));
</script>

<button
	onclick={() => {
		clearTimeout(timeout);
		timeout = setTimeout(lock(), 200);
		open = true;
	}}
>
	Open dialog
</button>
<Dialog.Root bind:open>
	<Dialog.Portal>
		<Dialog.Popup>
			<Dialog.Close>Close dialog</Dialog.Close>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
