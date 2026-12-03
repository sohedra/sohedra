<!--
  @component
  An icon that indicates that the trigger button opens a menu. Renders a `<span>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { iconStateMapping } from "./navigation-menu-attributes.js";
	import {
		NavigationMenuItemContext,
		NavigationMenuRootContext,
	} from "./navigation-menu-context.js";
	import type {
		NavigationMenuIconProps,
		NavigationMenuIconState,
	} from "./navigation-menu-types.js";

	// 1. Props
	let { ref = $bindable(null), children, ...rest }: NavigationMenuIconProps = $props();

	// 2. Store and context
	const store = NavigationMenuRootContext.get("NavigationMenu.Icon");
	const item = NavigationMenuItemContext.get("NavigationMenu.Icon");
	const state: NavigationMenuIconState = $derived({ open: store.isActiveItem(item.value) });
</script>

<!-- The user's `children`, else a down arrow. -->
{#snippet content({ state }: { state: NavigationMenuIconState })}{#if children}{@render children({
			state,
		})}{:else}▼{/if}{/snippet}

<Part
	tag="span"
	bind:ref
	{state}
	attrs={iconStateMapping}
	aria-hidden="true"
	user={rest}
	body={content}
/>
