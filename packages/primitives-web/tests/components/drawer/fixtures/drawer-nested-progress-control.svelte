<!--
  DrawerViewport.test.tsx's `NestedProgressControl`: a button that reports a nested swipe
  progress of 0.5 through the drawer it is rendered in (its root context's
  `onNestedSwipeProgressChange`).
-->
<script lang="ts">
	import { DrawerRootContext } from "#lib/components/drawer/drawer-context.js";

	const store = DrawerRootContext.get("Drawer.Popup");
</script>

<button type="button" onclick={() => store.stack.onNestedSwipeProgressChange(0.5)}
	>Set nested progress</button
>
