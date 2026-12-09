<!-- The conformance wrapper of Menu.CheckboxItemIndicator: a CheckboxItem in an open menu's Popup, checked by the state props. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Menu } from "#lib/components/menu/index.js";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Menu.Root open>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.CheckboxItem checked={partProps.checked === true}
					>{@render children()}</Menu.CheckboxItem
				>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
