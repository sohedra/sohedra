<!-- The conformance wrapper of Menu.RadioItemIndicator: a RadioItem in a RadioGroup in an open menu's Popup, checked by the state props. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Menu } from "#lib/components/menu/index.js";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Menu.Root open>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.RadioGroup value={partProps.checked === true ? "" : "other"}>
					<Menu.RadioItem value="">{@render children()}</Menu.RadioItem>
				</Menu.RadioGroup>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
