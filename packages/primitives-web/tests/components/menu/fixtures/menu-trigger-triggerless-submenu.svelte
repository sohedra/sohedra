<!--
  The `Submenu` helper (MenuRoot.triggerless.test.tsx): a submenu whose trigger shows
  `label` and opens on click unless `openOnHover`, with the remaining props on the SubmenuRoot.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuSubmenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		label,
		openOnHover = false,
		children,
		...props
	}: MenuSubmenuRootProps & { label: string; openOnHover?: boolean; children: Snippet } = $props();
</script>

<Menu.SubmenuRoot {...props}>
	<Menu.SubmenuTrigger {openOnHover} delay={0}>{label}</Menu.SubmenuTrigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>{@render children()}</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.SubmenuRoot>
