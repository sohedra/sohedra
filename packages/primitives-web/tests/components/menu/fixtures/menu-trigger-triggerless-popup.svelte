<!-- The `Popup` helper (MenuRoot.triggerless.test.tsx): a popup anchored to the body. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Menu } from "#lib/components/menu/index.js";

	let { keepMounted, children }: { keepMounted?: boolean; children: Snippet } = $props();
</script>

<Menu.Portal {keepMounted}>
	<Menu.Positioner anchor={document.body}>
		<Menu.Popup>{@render children()}</Menu.Popup>
	</Menu.Positioner>
</Menu.Portal>
