<!-- The "closed shadow root" › "still dismisses on a press outside the popup" tree. -->
<script lang="ts">
	import type { DialogRootChangeEventDetails } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		container,
		onOpenChange,
	}: {
		container?: HTMLElement | ShadowRoot | undefined;
		onOpenChange?: (open: boolean, details: DialogRootChangeEventDetails) => void;
	} = $props();
</script>

<div data-testid="outside">Outside</div>
<Dialog.Root defaultOpen modal={false} {onOpenChange}>
	<Dialog.Portal {container}>
		<Dialog.Popup data-testid="outer" />
	</Dialog.Portal>
</Dialog.Root>
