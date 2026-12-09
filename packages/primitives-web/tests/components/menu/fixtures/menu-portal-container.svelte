<!--
  A menu portalled into an element the app renders, whose reference arrives only after mount:
  around the menu (`ancestor`), or a sibling the app replaces with a new element twice right after
  mount (`replaced`, first `first`, then `second`). The demo portals into the body.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		container: place = "ancestor",
		open,
		defaultOpen,
		keepMounted = false,
		onOpenChangeComplete,
	}: {
		container?: "ancestor" | "replaced";
		/** Whether the menu is open, held by the app; uncontrolled when undefined. */
		open?: boolean;
		defaultOpen?: boolean;
		keepMounted?: boolean;
		onOpenChangeComplete?: MenuRootProps<unknown>["onOpenChangeComplete"];
	} = $props();

	let container = $state<HTMLElement | null>(null);
	let step = $state(0);

	$effect(() => {
		// The app's effect: two updates right after mount, the second replacing the container.
		if (place === "replaced" && step < 2) {
			step += 1;
		}
	});

	function attach(node: HTMLElement) {
		container = node;
		return () => {
			if (container === node) {
				container = null;
			}
		};
	}
</script>

{#snippet menu()}
	<Menu.Root {open} {defaultOpen} {onOpenChangeComplete}>
		<Menu.Trigger>Open menu</Menu.Trigger>
		<Menu.Portal {container} {keepMounted} data-testid="portal">
			<Menu.Positioner>
				<Menu.Popup data-testid="popup">
					<Menu.Item>Item</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

{#if place === "ancestor"}
	<div {@attach attach} data-testid="container">{@render menu()}</div>
{:else}
	{@render menu()}
	{#key step < 2}
		<div {@attach attach} data-testid={step < 2 ? "first" : "second"}></div>
	{/key}
{/if}
