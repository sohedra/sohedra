<!--
  DrawerVirtualKeyboardProvider.test.tsx's `DirectVirtualKeyboardTouchTarget`: an input whose own
  touch handlers are Drawer.VirtualKeyboardProvider's, called directly instead of through the
  Viewport.
-->
<script lang="ts">
	import { DrawerVirtualKeyboardContext } from "#lib/components/drawer/drawer-context.js";

	const virtualKeyboard = DrawerVirtualKeyboardContext.getOr(null);
</script>

<input
	data-testid="input"
	type="text"
	ontouchstart={(event) => virtualKeyboard?.onTouchStart(event)}
	ontouchend={(event) => virtualKeyboard?.onTouchEnd(event)}
/>
