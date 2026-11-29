<script lang="ts">
	import { Drawer } from "#lib/components/drawer/index.js";
</script>

<Drawer.Root modal={false}>
	<Drawer.Trigger>Open</Drawer.Trigger>
	<Drawer.Trigger disabled>Disabled</Drawer.Trigger>
	<Drawer.Close disabled>Close</Drawer.Close>
</Drawer.Root>
