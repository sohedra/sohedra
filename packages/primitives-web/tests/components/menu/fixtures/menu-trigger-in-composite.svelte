<!--
  A non-modal menu whose trigger is the middle item of a composite (`group`): a Toolbar.Button or a
  Toggle in a ToggleGroup, between "First" and "Last", under a `<div>` with `onParentKeyDown`.
  `portalInside` portals the menu into an element inside the toolbar.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import { ToggleGroup } from "#lib/components/toggle-group/index.js";
	import { Toggle } from "#lib/components/toggle/index.js";
	import { Toolbar } from "#lib/components/toolbar/index.js";

	let {
		group,
		portalInside = false,
		onParentKeyDown,
	}: {
		group: "toolbar" | "toggle-group";
		portalInside?: boolean;
		onParentKeyDown?: (event: KeyboardEvent) => void;
	} = $props();

	let inside: HTMLElement | null = $state(null);

	// Some parts type `id` as `string | undefined`, narrower than the render props' `id`.
	const untyped = (props: object): object => props;
</script>

{#snippet menuContent()}
	<Menu.Portal container={portalInside ? inside : undefined}>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item>Item</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}

<div onkeydown={onParentKeyDown} role="presentation">
	{#if group === "toolbar"}
		<Toolbar.Root>
			<Toolbar.Button>First</Toolbar.Button>
			<Menu.Root modal={false}>
				<Toolbar.Button>
					{#snippet render({ props })}
						<Menu.Trigger {...untyped(props)}>Open</Menu.Trigger>
					{/snippet}
				</Toolbar.Button>
				{@render menuContent()}
			</Menu.Root>
			<Toolbar.Button>Last</Toolbar.Button>
			<div bind:this={inside}></div>
		</Toolbar.Root>
	{:else}
		<ToggleGroup>
			<Toggle value="first">First</Toggle>
			<Menu.Root modal={false}>
				<Toggle value="open">
					{#snippet render({ props })}
						<Menu.Trigger {...untyped(props)} nativeButton>Open</Menu.Trigger>
					{/snippet}
				</Toggle>
				{@render menuContent()}
			</Menu.Root>
			<Toggle value="last">Last</Toggle>
		</ToggleGroup>
	{/if}
</div>
