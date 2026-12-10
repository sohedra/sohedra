<!--
  A (modal) Menu inside a dialog's popup, the dialog from Dialog's own variants fixture
  (`variant`: its trigger in the Root, detached, or two detached triggers).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	import DialogVariants, {
		type TestDialogVariant,
	} from "../../dialog/fixtures/dialog-variants.svelte";

	let { variant = "contained" }: { variant?: TestDialogVariant } = $props();
</script>

{#snippet popupChildren()}
	<Menu.Root>
		<Menu.Trigger>Open menu</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner data-testid="menu-positioner">
				<Menu.Popup>
					<Menu.Item>Item</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

<DialogVariants {variant} {popupChildren} />
