<!--
  The `NestedProgressControl`: a button that reports a nested swipe
  progress of 0.5 through the drawer it is rendered in (its root context's
  `moveNestedSwipe`).
-->
<script lang="ts">
	import { DrawerRootContext } from "#lib/components/drawer/drawer-context.js";

	const store = DrawerRootContext.get("Drawer.Popup");
</script>

<button type="button" onclick={() => store.stack.moveNestedSwipe(0.5)}>Set nested progress</button>
