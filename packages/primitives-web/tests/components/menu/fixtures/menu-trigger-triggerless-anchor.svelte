<!--
  The external-anchor `Demo`: an "Open" button that makes itself the anchor of a
  triggerless menu, open while it has an anchor; a close clears the anchor. the rule: `open` follows
  the anchor through the prop (a parent value), and the menu closes itself locally too.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	import Submenu from "./menu-trigger-triggerless-submenu.svelte";

	let {
		keepMounted,
		changed,
	}: { keepMounted: boolean; changed: (open: boolean, reason: string) => void } = $props();

	let anchor: HTMLButtonElement | null = $state(null);
</script>

<button type="button" onclick={(event) => (anchor = event.currentTarget)}>Open</button>
<Menu.Root
	open={Boolean(anchor)}
	onOpenChange={(open, details) => {
		changed(open, details.reason);
		if (!open) {
			anchor = null;
		}
	}}
>
	<Menu.Portal {keepMounted}>
		<Menu.Positioner {anchor}>
			<Menu.Popup>
				<Submenu label="More">
					<Menu.Item>Nested</Menu.Item>
				</Submenu>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
