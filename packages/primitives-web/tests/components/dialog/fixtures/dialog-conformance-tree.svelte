<!-- The popupConformanceTests tree for Dialog: Root, Trigger, Portal and Popup. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		popupProps = {},
	}: {
		open?: boolean;
		rootProps?: Record<string, unknown>;
		triggerProps?: Record<string, unknown>;
		portalProps?: Record<string, unknown>;
		popupProps?: Record<string, unknown>;
	} = $props();
</script>

<Dialog.Root bind:open {...rootProps}>
	<Dialog.Trigger {...triggerProps}>Open dialog</Dialog.Trigger>
	<Dialog.Portal {...portalProps}>
		<Dialog.Popup {...popupProps}>Dialog</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
