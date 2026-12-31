<!-- The MenuLinkItem router tree (react-router's MemoryRouter at "/"): the route's page ("page one" at "/", "page two" at "/two"), the location (`data-testid="location"`), and an open menu with… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	import ItemsRouterLink from "./menu-items-router-link.svelte";

	let { labels = ["link 1", "link 2"] }: { labels?: [string, string] } = $props();

	let pathname = $state("/");

	function navigate(to: string) {
		pathname = to;
	}
</script>

{#if pathname === "/"}
	<div>page one</div>
{:else if pathname === "/two"}
	<div>page two</div>
{/if}

<div data-testid="location">{pathname}</div>

<Menu.Root open>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.LinkItem>
					{#snippet render({ props, children })}
						<ItemsRouterLink {...props} to="/" {navigate}>{@render children?.()}</ItemsRouterLink>
					{/snippet}
					{labels[0]}
				</Menu.LinkItem>
				<Menu.LinkItem>
					{#snippet render({ props, children })}
						<ItemsRouterLink {...props} to="/two" {navigate}>
							{@render children?.()}
						</ItemsRouterLink>
					{/snippet}
					{labels[1]}
				</Menu.LinkItem>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
