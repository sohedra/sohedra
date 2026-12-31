<!-- The MenuPositioner `prop: anchor` trees: an open menu positioned at the bottom start of an anchor `<div>` rendered after it, inside a 50px margin. -->
<script lang="ts">
	import type { VirtualElement } from "@floating-ui/dom";

	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuPositionerProps,
		MenuRootChangeEventDetails,
	} from "#lib/components/menu/menu-types.js";

	let {
		anchor: kind,
		virtualElement,
	}: {
		anchor: "element" | "function" | "inline-function" | "virtual" | "toggle";
		virtualElement?: VirtualElement;
	} = $props();

	let anchorElement: HTMLDivElement | null = $state(null);
	let useElement = $state(true);

	const getAnchor = () => anchorElement;

	function onOpenChange(_open: boolean, details: MenuRootChangeEventDetails) {
		details.cancel();
	}

	const anchor: MenuPositionerProps["anchor"] = $derived.by(() => {
		switch (kind) {
			case "element":
				return anchorElement;
			case "function":
				return getAnchor;
			case "inline-function":
				return () => null;
			case "virtual":
				return virtualElement;
			default:
				return useElement ? anchorElement : undefined;
		}
	});
</script>

{#snippet menu()}
	<Menu.Root open {onOpenChange}>
		{#if kind === "toggle"}<Menu.Trigger style="height: 24px">trigger</Menu.Trigger>{/if}
		<Menu.Portal>
			<Menu.Positioner
				side="bottom"
				align="start"
				{anchor}
				arrowPadding={0}
				data-testid="positioner"
			>
				<Menu.Popup>
					<Menu.Item>1</Menu.Item>
					<Menu.Item>2</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

{#if kind === "virtual"}
	{@render menu()}
{:else}
	<div style="margin: 50px">
		{#if kind === "toggle"}
			<!-- Whole-pixel heights, so WebKit's text metrics don't put the anchor on a subpixel. -->
			<button type="button" style="height: 24px" onclick={() => (useElement = false)}>
				undefined
			</button>
			<button type="button" style="height: 24px" onclick={() => (useElement = true)}>ref</button>
		{/if}
		{@render menu()}
		<div
			data-testid="anchor"
			style={
				kind === "toggle" ? "margin-top: 100px; width: 10px; height: 10px" : "margin-top: 100px"
			}
			bind:this={anchorElement}
		></div>
	</div>
{/if}
