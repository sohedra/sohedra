<!--
  A Menu.Trigger inside an open Popover's popup (the "role prop inside a Popover" trees),
  rendered as a `<span>` with `nativeButton: false` when `nonNative` is set.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuTriggerState } from "#lib/components/menu/menu-types.js";
	import { Popover } from "#lib/components/popover/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let { nonNative = false }: { nonNative?: boolean } = $props();
</script>

{#snippet span({ props, children }: RenderSnippetProps<MenuTriggerState>)}
	<span {...props}>{@render children?.()}</span>
{/snippet}

<Popover.Root open>
	<Popover.Trigger>Open</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup>
				<Menu.Root>
					<Menu.Trigger
						data-testid="menu-trigger"
						render={nonNative ? span : undefined}
						nativeButton={!nonNative}
					/>
				</Menu.Root>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
