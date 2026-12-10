<script lang="ts">
	import type { DrawerRootProps } from "#lib/components/drawer/drawer-types.js";
	import { Drawer } from "#lib/components/drawer/index.js";

	import SnapPointControls from "./drawer-snap-point-controls.svelte";

	let { rootProps = {} }: { rootProps?: Partial<DrawerRootProps> } = $props();
</script>

<Drawer.Root {...rootProps}><SnapPointControls /></Drawer.Root>
