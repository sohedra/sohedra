<!--
  The MenuBackdrop pointer-events trees: a trigger with `delay={0}` (and `openOnHover` when
  `openOnHover` is set) and a backdrop in the portal beside the positioner.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { openOnHover = false }: { openOnHover?: boolean } = $props();
</script>

<Menu.Root>
	<Menu.Trigger delay={0} {openOnHover}>Open</Menu.Trigger>
	<Menu.Portal>
		<Menu.Backdrop data-testid="backdrop" />
		<Menu.Positioner>
			<Menu.Popup />
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
