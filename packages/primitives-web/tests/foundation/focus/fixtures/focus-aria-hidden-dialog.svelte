<!--
  The original focus manager test "true - applies aria-hidden to outside nodes"'s tree on a modal
  Dialog: the trigger (`reference`), an outside wrapper holding a live region and two
  buttons, and the popup (`floating`) without content.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
</script>

<Dialog.Root>
	<Dialog.Trigger data-testid="reference">Open</Dialog.Trigger>
	<div data-testid="outside-wrapper">
		<div data-testid="aria-live" aria-live="polite"></div>
		<button data-testid="btn-1">1</button>
		<button data-testid="btn-2">2</button>
	</div>
	<Dialog.Portal>
		<Dialog.Popup data-testid="floating" />
	</Dialog.Portal>
</Dialog.Root>
