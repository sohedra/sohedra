<!--
  The `popupConformanceTests` tree for AlertDialog: Root, Trigger, Portal and
  Popup with the parts' props spread on them. `open` is bound to the Root, so a spread can't
  override it.
-->
<script lang="ts">
	import type {
		AlertDialogPopupProps,
		AlertDialogPortalProps,
		AlertDialogRootProps,
		AlertDialogTriggerProps,
	} from "#lib/components/alert-dialog/alert-dialog-types.js";
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";

	let {
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		popupProps = {},
	}: {
		open?: boolean;
		rootProps?: Partial<AlertDialogRootProps>;
		triggerProps?: Partial<AlertDialogTriggerProps>;
		portalProps?: Partial<AlertDialogPortalProps>;
		popupProps?: Partial<AlertDialogPopupProps>;
	} = $props();
</script>

<AlertDialog.Root bind:open {...rootProps}>
	<AlertDialog.Trigger {...triggerProps}>Open dialog</AlertDialog.Trigger>
	<AlertDialog.Portal {...portalProps}>
		<AlertDialog.Popup {...popupProps}>Dialog</AlertDialog.Popup>
	</AlertDialog.Portal>
</AlertDialog.Root>
