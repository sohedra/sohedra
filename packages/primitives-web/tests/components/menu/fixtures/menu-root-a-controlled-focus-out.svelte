<!--
  The controlled `TestMenu` that ignores `focus-out` closes: the function binding drops that
  write of `open`, as a parent that doesn't call `setOpen` does (the rule: `cancel()` would refuse the
  change inside the menu instead).
-->
<script lang="ts">
	import { REASONS } from "@sohedra/primitives-core/foundation/kernel";

	import { Menu } from "#lib/components/menu/index.js";

	let open = $state(false);
	let lastReason: string | undefined;
</script>

<Menu.Root
	modal={false}
	bind:open={
		() => open,
		(nextOpen) => {
			if (lastReason !== REASONS.focusOut) {
				open = nextOpen ?? false;
			}
		}
	}
	onOpenChange={(_nextOpen, details) => {
		lastReason = details.reason;
	}}
>
	<Menu.Trigger>Toggle</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item>Item</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
