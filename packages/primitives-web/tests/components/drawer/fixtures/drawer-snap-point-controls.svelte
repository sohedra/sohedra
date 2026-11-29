<!--
  DrawerRoot.test.tsx's `SnapPointContextControls`: reads the drawer's active snap point and sets
  it through the Root's context (`setActiveSnapPoint`).
-->
<script lang="ts">
	import { DrawerRootContext } from "#lib/components/drawer/drawer-context.js";
	import { createChangeEventDetails, fallbackEvent } from "#lib/foundation/kernel/index.js";

	const store = DrawerRootContext.get("Drawer.Popup");
	const set = (value: string | number) =>
		store.setActiveSnapPoint(value, createChangeEventDetails("none", fallbackEvent()));
</script>

<output data-testid="context-active-snap-point">{String(store.activeSnapPoint)}</output>
<button onclick={() => set("100px")}>Set canceled snap point</button>
<button onclick={() => set(999)}>Set invalid snap point</button>
